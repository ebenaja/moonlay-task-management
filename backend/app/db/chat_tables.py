from app.db.session import engine
from app.models.chat import ChatConversation, ChatMessage


def create_chat_tables() -> None:
    """Create only the new chatbot tables; existing app tables are untouched."""
    ChatConversation.__table__.create(bind=engine, checkfirst=True)
    ChatMessage.__table__.create(bind=engine, checkfirst=True)
