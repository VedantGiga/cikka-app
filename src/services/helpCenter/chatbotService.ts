/**
 * Cikka Help Center - Chatbot Service Facade
 * 
 * Clean, unified interface connecting the Help Center UI to the local
 * rule-based conversation engine ("Brain").
 */

import { createInitialContext, recordUserTurn } from './conversationManager';
import { matchUserIntent } from './intentMatcher';
import { generateResponse } from './responseEngine';
import { ChatbotEngineResponse, ConversationContext, UserLiveSnapshot } from './types';

export class CikkaHelpCenterChatbotService {
  /**
   * Processes a user message locally, resolves user intent (including Hinglish and typos),
   * updates conversation memory, and returns an intelligent response with actionable next steps
   * and live user snapshot awareness.
   */
  public static processUserMessage(
    userMessage: string,
    currentContext?: ConversationContext,
    userName?: string,
    userSnapshot?: UserLiveSnapshot
  ): ChatbotEngineResponse {
    // 1. Ensure valid conversation context
    const context = currentContext || createInitialContext();

    // 2. Record user's turn & extract entities
    const updatedUserContext = recordUserTurn(context, userMessage);

    // 3. Match intent via multi-factor engine
    const matchResult = matchUserIntent(userMessage, updatedUserContext);

    // 4. Generate intelligent predefined response with user context
    const engineResponse = generateResponse(matchResult, updatedUserContext, userName, userSnapshot);

    return engineResponse;
  }

  /**
   * Clears conversational state and returns a clean context for a new question.
   */
  public static resetConversation(sessionId?: string): ConversationContext {
    return createInitialContext(sessionId);
  }
}
