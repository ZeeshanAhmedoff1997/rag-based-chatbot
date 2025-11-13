import logging
from typing import List, Dict, Any, Optional, AsyncIterator
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, SystemMessage, AIMessage, BaseMessage
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_core.runnables import RunnablePassthrough
from app.core.config import settings

logger = logging.getLogger(__name__)

class LangChainLLMService:
    
    def __init__(self):
        self.llm = ChatOpenAI(
            api_key=settings.OPENAI_API_KEY,
            model=settings.OPENAI_CHAT_MODEL,
            temperature=0.0,
            max_tokens=800,
            # Enterprise features
            max_retries=3,
            request_timeout=60.0,
            streaming=True,  # Enable streaming by default
            model_kwargs={
                "top_p": 0.9,
                "frequency_penalty": 0.1,
                "presence_penalty": 0.1
            }
        )
        logger.info(f"Initialized LangChain LLM with model: {settings.OPENAI_CHAT_MODEL}")
    
    async def generate_chat_completion(
        self, 
        system_prompt: str, 
        user_prompt: str, 
        temperature: float = 0.0,
        max_tokens: Optional[int] = None
    ) -> str:
        if not system_prompt.strip() or not user_prompt.strip():
            raise ValueError("System and user prompts cannot be empty")
        
        logger.info(f"Generating LangChain chat completion for prompt: '{user_prompt[:50]}...'")
        
        try:
            # Create temporary LLM with custom settings if needed
            llm = self.llm
            if temperature != 0.0 or max_tokens:
                llm = ChatOpenAI(
                    api_key=settings.OPENAI_API_KEY,
                    model=settings.OPENAI_CHAT_MODEL,
                    temperature=temperature,
                    max_tokens=max_tokens or 800,
                    max_retries=3,
                    request_timeout=60.0
                )
            
            # Create messages
            messages = [
                SystemMessage(content=system_prompt),
                HumanMessage(content=user_prompt)
            ]
            
            # Generate response
            response = await llm.ainvoke(messages)
            content = response.content
            
            logger.info(f"Successfully generated LangChain response ({len(content)} chars)")
            return content
            
        except Exception as e:
            logger.error(f"LangChain LLM error: {e}")
            raise
    
    async def generate_with_chain(
        self,
        prompt_template: ChatPromptTemplate,
        input_variables: Dict[str, Any]
    ) -> str:
        try:
            logger.info(f"Generating with LangChain chain, variables: {list(input_variables.keys())}")
            
            # Create chain
            chain = prompt_template | self.llm | StrOutputParser()
            
            # Generate response
            response = await chain.ainvoke(input_variables)
            
            logger.info(f"Successfully generated chain response ({len(response)} chars)")
            return response
            
        except Exception as e:
            logger.error(f"LangChain chain error: {e}")
            raise
    
    async def generate_streaming(
        self,
        system_prompt: str,
        user_prompt: str,
        temperature: float = 0.0
    ) -> AsyncIterator[str]:
        if not system_prompt.strip() or not user_prompt.strip():
            raise ValueError("System and user prompts cannot be empty")
        
        logger.info(f"Starting LangChain streaming for prompt: '{user_prompt[:50]}...'")
        
        try:
            # Create streaming LLM
            streaming_llm = ChatOpenAI(
                api_key=settings.OPENAI_API_KEY,
                model=settings.OPENAI_CHAT_MODEL,
                temperature=temperature,
                max_tokens=800,
                streaming=True,
                max_retries=3,
                request_timeout=60.0
            )
            
            messages = [
                SystemMessage(content=system_prompt),
                HumanMessage(content=user_prompt)
            ]
            
            # Stream response
            async for chunk in streaming_llm.astream(messages):
                if chunk.content:
                    yield chunk.content
            
            logger.info("Successfully completed LangChain streaming")
            
        except Exception as e:
            logger.error(f"LangChain streaming error: {e}")
            raise
    
    def create_prompt_template(
        self,
        system_message: str,
        human_message_template: str,
        input_variables: List[str]
    ) -> ChatPromptTemplate:
        return ChatPromptTemplate.from_messages([
            ("system", system_message),
            ("human", human_message_template)
        ]).partial()

# Global instance for reuse across the application
_llm_service: Optional[LangChainLLMService] = None

def get_llm_service() -> LangChainLLMService:
    global _llm_service
    if _llm_service is None:
        _llm_service = LangChainLLMService()
    return _llm_service

# Backward compatibility function
async def generate_chat_completion(system_prompt: str, user_prompt: str, temperature: float = 0.0) -> str:
    service = get_llm_service()
    return await service.generate_chat_completion(system_prompt, user_prompt, temperature)
