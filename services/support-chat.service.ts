import { authApiClient } from "@/lib/api/auth-client";

export interface SupportThreadItem {
    id: number;
    user: number;
    subject: "booking" | "payment" | "complaint" | "other";
    subject_display: string;
    status: "open" | "resolved" | "closed";
    status_display: string;
    last_message: string;
    unread_count: number;
    last_message_at: string;
    created_at: string;
    updated_at: string;
}

export interface SupportMessageItem {
    id: number;
    thread: number;
    sender: number;
    sender_name: string;
    is_staff_reply: boolean;
    body: string;
    is_read: boolean;
    created_at: string;
}

export const getSupportThreads = async (): Promise<SupportThreadItem[]> => {
    const data = await authApiClient.get<SupportThreadItem[]>("/api/notifications/support-chat/");
    return Array.isArray(data) ? data : [];
};

export const createSupportThread = async (payload: {
    subject: "booking" | "payment" | "complaint" | "other";
    message: string;
}): Promise<SupportThreadItem> => {
    return authApiClient.post<SupportThreadItem>("/api/notifications/support-chat/", payload);
};

export const getSupportMessages = async (threadId: number): Promise<SupportMessageItem[]> => {
    const data = await authApiClient.get<SupportMessageItem[]>(
        `/api/notifications/support-chat/${threadId}/messages/`
    );
    return Array.isArray(data) ? data : [];
};

export const sendSupportMessage = async (
    threadId: number,
    body: string
): Promise<SupportMessageItem> => {
    return authApiClient.post<SupportMessageItem>(
        `/api/notifications/support-chat/${threadId}/send/`,
        { body }
    );
};
