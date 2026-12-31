import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.chat import ChatConversation, ChatMessage
from app.schemas.chat import (
    ChatConversationResponse,
    ChatMessageResponse,
    ChatRequest,
    ChatResponse,
)
from app.services.chat_service import (
    ChatServiceError,
    generate_chat_response,
)
from app.services.task_query_service import TASK_OWNER_CONTEXT_KEY


logger = logging.getLogger(__name__)

router = APIRouter(prefix="/chat", tags=["Chat"])


def _get_owned_conversation(
    db: Session,
    conversation_id: int,
    user_id: int,
) -> ChatConversation:
    conversation = (
        db.query(ChatConversation)
        .filter(
            ChatConversation.id == conversation_id,
            ChatConversation.user_id == user_id,
        )
        .first()
    )

    if conversation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found.",
        )

    return conversation


@router.get(
    "/conversations",
    response_model=list[ChatConversationResponse],
)
def list_conversations(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return (
        db.query(ChatConversation)
        .filter(ChatConversation.user_id == current_user.id)
        .order_by(ChatConversation.updated_at.desc(), ChatConversation.id.desc())
        .all()
    )


@router.post(
    "/conversations",
    response_model=ChatConversationResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_conversation(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    conversation = ChatConversation(
        user_id=current_user.id,
        title="Percakapan baru",
    )
    db.add(conversation)
    db.commit()
    db.refresh(conversation)
    return conversation


@router.get(
    "/conversations/{conversation_id}/messages",
    response_model=list[ChatMessageResponse],
)
def list_conversation_messages(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    _get_owned_conversation(db, conversation_id, current_user.id)
    return (
        db.query(ChatMessage)
        .filter(ChatMessage.conversation_id == conversation_id)
        .order_by(ChatMessage.id.asc())
        .all()
    )


@router.delete(
    "/conversations/{conversation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    conversation = _get_owned_conversation(db, conversation_id, current_user.id)
    db.delete(conversation)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "",
    response_model=ChatResponse,
    status_code=status.HTTP_200_OK,
)
def create_chat_response(
    payload: ChatRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Generate and persist one turn within the authenticated user's chat."""
    if payload.conversation_id is None:
        conversation = ChatConversation(
            user_id=current_user.id,
            title="Percakapan baru",
        )
        db.add(conversation)
        db.commit()
        db.refresh(conversation)
    else:
        conversation = _get_owned_conversation(
            db,
            payload.conversation_id,
            current_user.id,
        )

    try:
        # Trusted owner scope for Direct Query and Gemini Function Calling.
        # The value is taken from JWT-authenticated current_user, never from
        # request JSON, message text, or model-provided function arguments.
        db.info[TASK_OWNER_CONTEXT_KEY] = current_user.id

        answer = generate_chat_response(
            db=db,
            message=payload.message,
        )

        user_message = ChatMessage(
            conversation_id=conversation.id,
            role="user",
            content=payload.message,
        )
        assistant_message = ChatMessage(
            conversation_id=conversation.id,
            role="assistant",
            content=answer,
        )

        has_messages = (
            db.query(ChatMessage.id)
            .filter(ChatMessage.conversation_id == conversation.id)
            .first()
            is not None
        )
        if not has_messages and conversation.title == "Percakapan baru":
            normalized_title = " ".join(payload.message.split())
            conversation.title = (
                normalized_title[:117] + "..."
                if len(normalized_title) > 120
                else normalized_title
            )

        conversation.updated_at = datetime.now(timezone.utc)
        db.add_all([user_message, assistant_message])
        db.commit()

        return ChatResponse(
            answer=answer,
            conversation_id=conversation.id,
        )

    except ChatServiceError as exc:
        db.rollback()
        logger.warning("Chat service could not complete the request: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Chat service is temporarily unavailable.",
        ) from exc
    except Exception as exc:
        db.rollback()
        logger.exception("Failed to persist chat interaction.")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to save the chat response.",
        ) from exc
