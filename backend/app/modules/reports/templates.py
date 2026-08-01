DISCLAIMER = "内容仅用于传统文化体验、社交破冰与自我探索，不构成现实决策建议。"


def template_for(task_type: str, facts: dict[str, object]) -> dict[str, object]:
    common = {"disclaimer": DISCLAIMER}
    if task_type == "personality_report":
        return {
            **common,
            "personality_name": facts.get("personality_name", "五行人格"),
            "summary": "你重视关系中的真实回应，也愿意在熟悉之后逐渐表达自己。",
            "strengths": ["重视承诺", "愿意成长", "关注相处感受"],
            "communication_tip": "先描述自己的感受，再邀请对方说出不同的看法。",
        }
    if task_type == "career_report":
        return {
            **common,
            "title": "事业方向深度分析",
            "summary": "你更适合目标清晰、同时保留自主发挥空间的工作方式。",
            "suggestions": ["建立可衡量的小目标", "保留持续学习的时间", "选择能看到反馈的协作方式"],
            "is_demo_unlock": True,
        }
    if task_type == "wealth_report":
        return {
            **common,
            "title": "财务习惯深度分析",
            "summary": "你可能更适合稳定规划与弹性空间并存的资金管理方式。",
            "suggestions": ["先建立安全缓冲", "记录决策依据", "避免因短期情绪做重大决定"],
            "is_demo_unlock": True,
        }
    if task_type == "marriage_report":
        return {
            **common,
            "title": "亲密关系深度分析",
            "summary": "你重视关系的确定感，也需要双方保留调整和表达的空间。",
            "suggestions": ["及时确认彼此期待", "冲突时先降低表达强度", "共同建立可执行的相处习惯"],
            "is_demo_unlock": True,
        }
    if task_type == "relationship_report":
        return {
            **common,
            "relationship_type": facts.get("relationship_type", "共同探索"),
            "keywords": facts.get("keywords", ["理解", "边界", "成长"]),
            "attraction": "你们的差异容易带来新鲜视角，也可能让对话更有推进感。",
            "support": "当一方愿意说明需求时，另一方更容易找到自然的回应方式。",
            "friction": "节奏不同的时候，不急于替对方下结论会更有帮助。",
            "suggestion": "把判断换成好奇，多问一个具体问题，再表达自己的立场。",
            "icebreaker": "最近有什么小事让你觉得生活突然变得有趣？",
        }
    raise ValueError("unsupported report task")

