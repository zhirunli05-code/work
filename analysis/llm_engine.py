import json

from langchain_core.messages import HumanMessage, SystemMessage
from langchain_openai import ChatOpenAI

from core.config import Config


class LLMVerifier:
    def __init__(self):
        self.client = None
        if Config.OPENAI_BASE_URL and Config.OPENAI_API_KEY and Config.OPENAI_MODEL:
            self.client = ChatOpenAI(
                model=Config.OPENAI_MODEL,
                api_key=Config.OPENAI_API_KEY,
                base_url=Config.OPENAI_BASE_URL,
                temperature=Config.LLM_TEMPERATURE,
                timeout=Config.LLM_TIMEOUT,
            )

    def _invoke_json(self, system_prompt, user_prompt):
        if not self.client:
            return None

        try:
            response = self.client.invoke(
                [
                    SystemMessage(content=system_prompt),
                    HumanMessage(content=user_prompt),
                ]
            )
        except Exception as exc:
            print(f"LLM 调用失败，已跳过校验: {exc}")
            return None

        content = response.content if isinstance(response.content, str) else "".join(
            block.get("text", "") for block in response.content if isinstance(block, dict)
        )
        try:
            return json.loads(content)
        except json.JSONDecodeError:
            print("LLM 返回非 JSON，已跳过校验")
            return None

    def analyze_subtext(self, text):
        result = self._invoke_json(
            system_prompt=(
                "你是潜台词分析器。请识别一句话里可能的隐性动机、操控方式或责任转移模式。"
                "只能返回 JSON，格式为 {\"tags\": [{\"text\": \"...\", \"type\": \"danger|warning|info\"}], \"content\": \"...\"}。"
            ),
            user_prompt=f"请分析这句话的潜台词：{text}",
        )
        if not result:
            return None

        tags = result.get("tags") or []
        normalized_tags = [
            {
                "text": tag.get("text", "潜在操控"),
                "type": tag.get("type", "warning"),
            }
            for tag in tags
            if isinstance(tag, dict)
        ]
        return {
            "tags": normalized_tags,
            "content": result.get("content") or "该表达可能带有隐性情绪施压，需要结合具体语境判断。",
        }

    def verify_same_event(self, new_title, event_title, event_summary):
        progress = event_summary or event_title
        result = self._invoke_json(
            system_prompt=(
                "你是舆情事件归并校验器。判断新报道是否属于已有事件。"
                "只能返回 JSON，格式为 {\"is_same_event\": true|false, \"reason\": \"...\"}。"
            ),
            user_prompt=(
                f"已有事件标题：{event_title}\n"
                f"已有事件进展：{progress}\n"
                f"新报道标题：{new_title}"
            ),
        )
        if not result:
            return False, "LLM unavailable"
        return bool(result.get("is_same_event")), result.get("reason") or "LLM校验通过"

    def update_summary(self, new_title, event_title, old_summary):
        progress = old_summary or event_title
        result = self._invoke_json(
            system_prompt=(
                "你是舆情事件摘要更新器。请基于已有事件脉络和新报道，"
                "输出更新后的事件摘要。只能返回 JSON，格式为 {\"summary\": \"...\"}。"
            ),
            user_prompt=(
                f"已有事件标题：{event_title}\n"
                f"已有事件摘要：{progress}\n"
                f"新报道标题：{new_title}"
            ),
        )
        if not result:
            return progress
        return result.get("summary") or progress
