from extensions import db


game_category = db.Table(
    'game_category',
    db.Column('game_id', db.Integer, db.ForeignKey('games.game_id', ondelete='CASCADE'), primary_key=True),
    db.Column('category_id', db.Integer, db.ForeignKey('game_categories.category_id', ondelete='CASCADE'), primary_key=True),
)


class GameCategory(db.Model):
    __tablename__ = 'game_categories'

    category_id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(255), nullable=False)
    bgg_id = db.Column(db.Integer)

    def to_dict(self):
        return {
            'category_id': self.category_id,
            'name': self.name,
            'bgg_id': self.bgg_id,
        }
