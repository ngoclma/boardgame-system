from . import db
from .game_category import game_category
from datetime import datetime

class Game(db.Model):
    __tablename__ = 'games'
    
    game_id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text)
    release_year = db.Column(db.Integer)
    image_url = db.Column(db.String(512))
    min_players = db.Column(db.Integer)
    max_players = db.Column(db.Integer)
    avg_play_time = db.Column(db.Integer)
    bgg_id = db.Column(db.Integer)
    publisher = db.Column(db.String(255))
    comment = db.Column(db.Text)
    complexity = db.Column(db.Numeric(5, 2))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    game_type = db.Column(db.Text)
    
    # Relationships
    plays = db.relationship('GamePlay', backref='game', lazy=True)
    categories = db.relationship(
        'GameCategory',
        secondary=game_category,
        backref=db.backref('games', lazy='dynamic'),
        lazy='selectin',
    )
    
    def to_dict(self):
        return {
            'game_id': self.game_id,
            'name': self.name,
            'description': self.description,
            'release_year': self.release_year,
            'image_url': self.image_url,
            'min_players': self.min_players,
            'max_players': self.max_players,
            'avg_play_time': self.avg_play_time,
            'bgg_id': self.bgg_id,
            'publisher': self.publisher,
            'complexity': self.complexity,
            'comment': self.comment,
            'game_type': self.game_type,
            'categories': [category.to_dict() for category in sorted(self.categories, key=lambda item: item.name.lower())],
            'created_at': self.created_at.isoformat() if self.created_at else None
        }