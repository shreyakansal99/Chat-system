export const formatConversationTime = (dateString?: string): string => {
    if (!dateString) return "";

    const date = new Date(dateString);
    const now = new Date();

    const isToday = date.toDateString() === now.toDateString();

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday = date.toDateString() === yesterday.toDateString();

    if (isToday) {
        return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }

    if (isYesterday) {
        return "Yesterday";
    }

    // Older than yesterday — show the date
    const isThisYear = date.getFullYear() === now.getFullYear();
    return date.toLocaleDateString([], {
        day: "2-digit",
        month: "short",
        year: isThisYear ? undefined : "numeric",
    });
};

export const formatMessageTime = (dateString: string): string => {
    return new Date(dateString).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

export const formatDateDivider = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();

    const isToday = date.toDateString() === now.toDateString();
    if (isToday) return "Today";

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday = date.toDateString() === yesterday.toDateString();
    if (isYesterday) return "Yesterday";

    return date.toLocaleDateString([], { day: "2-digit", month: "long", year: "numeric" });
};