import os

import chainlit as cl
import dotenv
dotenv.load_dotenv()
from agents import InputGuardrailTripwireTriggered, Runner, SQLiteSession
from nutrition_agent import exa_search_mcp, nutrition_agent
from openai.types.responses import ResponseTextDeltaEvent




@cl.on_chat_start
async def on_chat_start():
    session_id = cl.user_session.get("id")
    session = SQLiteSession(session_id)
    cl.user_session.set("agent_session", session)
    # This is the only change in this file compared to the chatbot/agentic_chatbot.py file
    await exa_search_mcp.connect()


@cl.on_message
async def on_message(message: cl.Message):
    session = cl.user_session.get("agent_session")

    try:
        result = Runner.run_streamed(
            nutrition_agent,
            message.content,
            session=session,
        )

        msg = cl.Message(content="")

        async for event in result.stream_events():
            if event.type == "raw_response_event" and isinstance(
                event.data, ResponseTextDeltaEvent
            ):
                await msg.stream_token(token=event.data.delta)
                print(event.data.delta, end="", flush=True)

            elif (
                event.type == "raw_response_event"
                and hasattr(event.data, "item")
                and hasattr(event.data.item, "type")
                and event.data.item.type == "function_call"
                and len(event.data.item.arguments) > 0
            ):
                with cl.Step(name=event.data.item.name, type="tool") as step:
                    step.input = event.data.item.arguments

        await msg.update()

    except InputGuardrailTripwireTriggered:
        await cl.Message(
            content="I can only help with food, nutrition, calories, recipes, and breakfast planning."
        ).send()
    except Exception as e:
        print(f"Application error: {e}")
        await cl.Message(
            content="Something went wrong while processing your request. Please try again."
        ).send()

@cl.password_auth_callback
def auth_callback(username: str, password: str):
    expected_username = os.getenv("CHAINLIT_USERNAME")
    expected_password = os.getenv("CHAINLIT_PASSWORD")

    if not expected_username or not expected_password:
        return None

    if username == expected_username and password == expected_password:
        return cl.User(
            identifier="Student",
            metadata={"role": "student", "provider": "credentials"},
        )

    return None
