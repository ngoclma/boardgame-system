from flask import Blueprint, request, jsonify
from extensions import db
from models.game import Game
from models.game_category import GameCategory
from services.game_service import fetch_game_from_bgg, get_all_games, get_game_by_id, get_all_categories, sync_game_categories
from services.bgg_service import import_bgg_collection

game_bp = Blueprint('game_bp', __name__)


def apply_categories(game, category_data):
    """Replace a game's categories using category objects, IDs, or names."""
    if category_data is None:
        return

    game.categories = []
    normalized = []

    for item in category_data:
        if isinstance(item, dict):
            normalized.append({
                'bgg_id': item.get('bgg_id'),
                'name': item.get('name'),
            })
        elif isinstance(item, int):
            category = db.session.get(GameCategory, item)
            if category:
                game.categories.append(category)
        elif isinstance(item, str):
            normalized.append({'name': item})

    sync_game_categories(game, normalized)


@game_bp.route('/', methods=['GET'])
def get_games():
    """Get all games"""
    games = get_all_games(
        game_type=request.args.get('game_type'),
        categories=request.args.getlist('category'),
    )
    return jsonify([game.to_dict() for game in games])

@game_bp.route('/<int:game_id>', methods=['GET'])
def get_game(game_id):
    """Get a game by ID"""
    game = get_game_by_id(game_id)
    if not game:
        return jsonify({'error': 'Game not found'}), 404
    return jsonify(game.to_dict())

@game_bp.route('/', methods=['POST'])
def create_game():
    """Create a new game"""
    data = request.json
    bgg_data = None
    
    # If BGG ID is provided, fetch data from BGG API
    if 'bgg_id' in data and data['bgg_id']:
        bgg_data = fetch_game_from_bgg(data['bgg_id'])
        if bgg_data:
            data.update(bgg_data)
    
    game = Game(
        name=data.get('name'),
        description=data.get('description'),
        min_players=data.get('min_players'),
        max_players=data.get('max_players'),
        avg_play_time=data.get('avg_play_time'),
        image_url=data.get('image_url'),
        bgg_id=data.get('bgg_id'),
        release_year=data.get('release_year'),
        publisher=data.get('publisher'),
        complexity=data.get('averageweight') or data.get('complexity'),
        game_type=data.get('game_type'),
    )
    
    db.session.add(game)
    apply_categories(game, data.get('categories'))

    db.session.commit()
    
    # Sync game categories
    categories = data.get('categories')
    if categories:
        sync_game_categories(game, categories)
    
    return jsonify(game.to_dict()), 201

@game_bp.route('/<int:game_id>', methods=['PUT'])
def update_game(game_id):
    """Update a game"""
    game = get_game_by_id(game_id)
    if not game:
        return jsonify({'error': 'Game not found'}), 404
    
    data = request.json
    
    game.name = data.get('name', game.name)
    game.description = data.get('description', game.description)
    game.min_players = data.get('min_players', game.min_players)
    game.max_players = data.get('max_players', game.max_players)
    game.avg_play_time = data.get('avg_play_time', game.avg_play_time)
    game.image_url = data.get('image_url', game.image_url)
    game.bgg_id = data.get('bgg_id', game.bgg_id)
    game.game_type = data.get('game_type', game.game_type)
    game.release_year = data.get('release_year', game.release_year)
    game.publisher = data.get('publisher', game.publisher)
    
    apply_categories(game, data.get('categories'))
    db.session.commit()
    
    return jsonify(game.to_dict())

@game_bp.route('/<int:game_id>', methods=['DELETE'])
def delete_game(game_id):
    """Delete a game"""
    game = get_game_by_id(game_id)
    if not game:
        return jsonify({'error': 'Game not found'}), 404
    
    db.session.delete(game)
    db.session.commit()
    
    return jsonify({'message': 'Game deleted successfully'})

@game_bp.route('/import-bgg', methods=['POST'])
def import_bgg_games():
    try:
        username = request.json.get('username')
        if not username:
            return jsonify({'error': 'BGG username is required'}), 400
            
        added_games, errors = import_bgg_collection(username)

        print(added_games)
        
        return jsonify({
            'addedGames': [game.to_dict() for game in added_games],
            'errors': errors
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@game_bp.route('/categories', methods=['GET'])
def get_game_categories():
    """Get all available game categories."""
    return jsonify([category.to_dict() for category in get_all_categories()])