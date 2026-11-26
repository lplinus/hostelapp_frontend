"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
    ChevronDown,
    ChevronUp,
    Mail,
    Phone,
    MessageSquare,
    Send,
    AlertCircle,
    Plus,
    LifeBuoy,
    ArrowLeft,
    Reply,
    User as UserIcon,
    ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
    getSupportThreads,
    createSupportThread,
    getSupportMessages,
    sendSupportMessage,
    type SupportThreadItem,
} from "@/services/support-chat.service";

const faqs = [
    {
        question: "How do I cancel my booking?",
        answer: "To cancel a booking, go to the 'Bookings' tab in your dashboard, select the active booking, and click the 'Cancel' button. Please note that cancellations are subject to our refund policy.",
    },
    {
        question: "How are payments processed?",
        answer: "We accept all major credit cards, UPI, and net banking. Payments are securely processed through our payment gateway. For monthly rentals, automated billing can be set up.",
    },
    {
        question: "Can I change my room type after booking?",
        answer: "Room changes are subject to availability. Please contact support or your property manager directly through the dashboard to request a room modification.",
    },
    {
        question: "What is the standard check-in/check-out time?",
        answer: "Standard check-in time is generally 12:00 PM and check-out is strictly by 11:00 AM. If you require early check-in or late check-out, please inform us beforehand.",
    },
    {
        question: "Are guests allowed in my room?",
        answer: "Visitor policies vary by property. Generally, visitors are allowed in common areas during visiting hours (usually 10 AM to 8 PM) but are not permitted inside private rooms for security reasons.",
    },
];

function formatRelativeTime(iso: string) {
    try {
        const diffMs = Date.now() - new Date(iso).getTime();
        const mins = Math.floor(diffMs / 60000);
        if (mins < 1) return "Just now";
        if (mins < 60) return `${mins} min${mins === 1 ? "" : "s"} ago`;
        const hours = Math.floor(mins / 60);
        if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
        const days = Math.floor(hours / 24);
        return `${days} day${days === 1 ? "" : "s"} ago`;
    } catch {
        return "";
    }
}

function formatDateTime(iso: string) {
    try {
        return new Date(iso).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    } catch {
        return "";
    }
}

export default function HelpSupportContent() {
    const queryClient = useQueryClient();
    const [openFaq, setOpenFaq] = useState<number | null>(0);
    const [selectedThreadId, setSelectedThreadId] = useState<number | null>(null);
    const [isRaiseOpen, setIsRaiseOpen] = useState(false);
    const [showOpenQueries, setShowOpenQueries] = useState(true);
    const [showClosedQueries, setShowClosedQueries] = useState(true);

    // New query form state
    const [subject, setSubject] = useState<SupportThreadItem["subject"]>("booking");
    const [initialMessage, setInitialMessage] = useState("");

    // Reply form state
    const [replyBody, setReplyBody] = useState("");
    const [showReplyBox, setShowReplyBox] = useState(false);

    const toggleFaq = (index: number) => {
        setOpenFaq(openFaq === index ? null : index);
    };

    const { data: threads = [], isLoading: isThreadsLoading } = useQuery({
        queryKey: ["supportChatThreads"],
        queryFn: getSupportThreads,
        refetchInterval: 5000,
    });

    const openThreads = threads.filter((t) => t.status === "open");
    const closedThreads = threads.filter((t) => t.status !== "open");
    const activeThread = threads.find((t) => t.id === selectedThreadId) ?? null;

    const { data: messages = [] } = useQuery({
        queryKey: ["supportChatMessages", selectedThreadId],
        queryFn: () => getSupportMessages(selectedThreadId as number),
        enabled: !!selectedThreadId,
        refetchInterval: 3000,
    });

    const createThreadMutation = useMutation({
        mutationFn: createSupportThread,
        onSuccess: (created) => {
            queryClient.invalidateQueries({ queryKey: ["supportChatThreads"] });
            setIsRaiseOpen(false);
            setInitialMessage("");
            setSelectedThreadId(created.id);
            setShowReplyBox(false);
            toast.success("Query raised successfully!");
        },
        onError: () => toast.error("Failed to raise query."),
    });

    const sendMessageMutation = useMutation({
        mutationFn: ({ threadId, body }: { threadId: number; body: string }) =>
            sendSupportMessage(threadId, body),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["supportChatMessages", selectedThreadId] });
            queryClient.invalidateQueries({ queryKey: ["supportChatThreads"] });
            setReplyBody("");
            setShowReplyBox(false);
            toast.success("Reply sent.");
        },
        onError: () => toast.error("Failed to send reply."),
    });

    const handleRaiseSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!initialMessage.trim()) return;
        createThreadMutation.mutate({ subject, message: initialMessage.trim() });
    };

    const handleSendReply = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!selectedThreadId || !replyBody.trim()) return;
        sendMessageMutation.mutate({ threadId: selectedThreadId, body: replyBody.trim() });
    };

    const renderQueryCard = (t: SupportThreadItem) => (
        <div
            key={t.id}
            onClick={() => {
                setSelectedThreadId(t.id);
                setIsRaiseOpen(false);
                setShowReplyBox(false);
            }}
            className="group w-full rounded-xl border border-border/80 bg-card p-4 sm:p-5 hover:border-[#312E81]/35 hover:shadow-sm transition-all duration-200 cursor-pointer space-y-2"
        >
            <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                    <h3 className="text-sm font-bold text-foreground group-hover:text-[#312E81] dark:group-hover:text-indigo-300 transition-colors">
                        {t.subject_display} • Support
                    </h3>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground/70">Ticket #{t.id}</span>
                        <span>•</span>
                        <span>Raised {formatRelativeTime(t.created_at)}</span>
                        <span>•</span>
                        <span
                            className={cn(
                                "px-2 py-0.5 text-[11px] font-medium rounded-sm border",
                                t.status === "open"
                                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
                                    : "bg-muted text-foreground/75 border-border/60"
                            )}
                        >
                            {t.status_display}
                        </span>
                        {t.unread_count > 0 && (
                            <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-sm bg-[#312E81] text-white">
                                {t.unread_count} new reply
                            </span>
                        )}
                    </div>
                </div>
                {t.status === "open" && (
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={(e) => {
                            e.stopPropagation();
                            setSelectedThreadId(t.id);
                            setIsRaiseOpen(false);
                            setShowReplyBox(true);
                        }}
                        className="h-7.5 px-3 text-xs font-medium rounded-md border-border/80 hover:border-[#312E81]/40 gap-1.5 shrink-0 cursor-pointer"
                    >
                        <Reply size={12} />
                        <span>Reply</span>
                    </Button>
                )}
            </div>
            <p className="text-xs text-muted-foreground line-clamp-1 pt-0.5">
                {t.last_message || "No description provided."}
            </p>
        </div>
    );

    return (
        <div className="space-y-6 pb-10 animate-in fade-in duration-300">
            {/* 1. Top Header (Keep Call & Email intact) */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 bg-card border border-border/80 rounded-lg p-4 sm:p-4.5 shadow-2xs">
                <div className="space-y-0.5">
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[11px] font-semibold bg-[#312E81]/10 text-[#312E81] dark:bg-indigo-950/60 dark:text-indigo-300 border border-[#312E81]/20">
                        <LifeBuoy size={12} />
                        <span>Support Desk</span>
                    </div>
                    <h1 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
                        Help &amp; Support
                    </h1>
                    <p className="text-xs text-muted-foreground">
                        Raise a query with our company support team, track ticket history, or browse FAQs below.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-border/80 bg-background text-xs text-foreground">
                        <Phone size={12} className="text-[#312E81] dark:text-indigo-400" />
                        <span className="font-semibold">+91 98765 43210</span>
                        <span className="text-[10px] text-muted-foreground hidden sm:inline">• Mon–Sat 9AM–8PM</span>
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-border/80 bg-background text-xs text-foreground">
                        <Mail size={12} className="text-[#312E81] dark:text-indigo-400" />
                        <span className="font-semibold">support@hostelin.com</span>
                    </div>
                </div>
            </div>

            {/* Centered Content Column for Queries & FAQs */}
            <div className="max-w-3xl mx-auto w-full space-y-8 pt-1">
                {/* 2. Support Queries Section */}
                {isRaiseOpen ? (
                    <div className="space-y-3 animate-in slide-in-from-right-4 fade-in duration-200">
                        <button
                            type="button"
                            onClick={() => setIsRaiseOpen(false)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#312E81] dark:text-indigo-400 hover:underline cursor-pointer"
                        >
                            <ArrowLeft size={13} />
                            <span>View All Tickets</span>
                        </button>

                        <Card className="border border-border/80 rounded-xl bg-card shadow-xs">
                            <CardContent className="p-5 sm:p-6 space-y-4">
                                <div className="flex items-center gap-2 border-b border-border/60 pb-3.5">
                                    <MessageSquare size={15} className="text-[#312E81] dark:text-indigo-400" />
                                    <h2 className="text-sm font-bold text-foreground">Raise New Query</h2>
                                </div>

                                <form onSubmit={handleRaiseSubmit} className="space-y-4">
                                    <div>
                                        <label className="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                                            Topic
                                        </label>
                                        <select
                                            value={subject}
                                            onChange={(e) => setSubject(e.target.value as SupportThreadItem["subject"])}
                                            className="w-full h-9 px-3 bg-background border border-border/80 text-foreground text-xs rounded-md focus:border-[#312E81] outline-none"
                                            required
                                        >
                                            <option value="booking">Booking Issue</option>
                                            <option value="payment">Payment / Refund</option>
                                            <option value="complaint">Lodge a Complaint</option>
                                            <option value="other">Other Inquiry</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                                            Description
                                        </label>
                                        <textarea
                                            rows={4}
                                            value={initialMessage}
                                            onChange={(e) => setInitialMessage(e.target.value)}
                                            className="w-full bg-background border border-border/80 text-foreground text-xs rounded-md focus:border-[#312E81] p-3 outline-none resize-none"
                                            placeholder="Describe your query for the company support team..."
                                            required
                                        />
                                    </div>
                                    <div className="flex justify-end">
                                        <Button
                                            type="submit"
                                            disabled={createThreadMutation.isPending}
                                            className="h-8.5 px-4 rounded-md bg-[#312E81] hover:bg-[#1E1B4B] text-white text-xs font-semibold gap-1.5 cursor-pointer"
                                        >
                                            <Send size={13} />
                                            <span>Raise Query</span>
                                        </Button>
                                    </div>
                                </form>
                            </CardContent>
                        </Card>
                    </div>
                ) : selectedThreadId && activeThread ? (
                    <div className="space-y-3.5 animate-in slide-in-from-right-4 fade-in duration-200">
                        <button
                            type="button"
                            onClick={() => {
                                setSelectedThreadId(null);
                                setShowReplyBox(false);
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#312E81] dark:text-indigo-400 hover:underline cursor-pointer"
                        >
                            <ArrowLeft size={13} />
                            <span>View All Tickets</span>
                        </button>

                        <Card className="border border-border/80 rounded-xl bg-card shadow-xs overflow-hidden">
                            {/* Ticket Header */}
                            <div className="p-5 sm:px-6 border-b border-border/60 flex items-start justify-between gap-4">
                                <div className="space-y-1">
                                    <h2 className="text-sm sm:text-base font-bold text-foreground">
                                        {activeThread.subject_display} • Support
                                    </h2>
                                    <p className="text-xs text-muted-foreground">
                                        #{activeThread.id} • {formatDateTime(activeThread.created_at)}
                                    </p>
                                </div>
                                <span
                                    className={cn(
                                        "px-2.5 py-0.5 text-[11px] font-medium rounded-sm border shrink-0",
                                        activeThread.status === "open"
                                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
                                            : "bg-muted text-foreground/80 border-border/70"
                                    )}
                                >
                                    {activeThread.status_display}
                                </span>
                            </div>

                            {/* Conversation Entries */}
                            <div className="divide-y divide-border/60">
                                {messages.length === 0 ? (
                                    <p className="text-xs text-muted-foreground text-center py-10">
                                        No updates on this ticket yet.
                                    </p>
                                ) : (
                                    messages.map((m) => (
                                        <div key={m.id} className="p-5 sm:px-6 flex items-start gap-3.5">
                                            <div
                                                className={cn(
                                                    "w-8 h-8 rounded-full flex items-center justify-center shrink-0 border",
                                                    m.is_staff_reply
                                                        ? "bg-[#312E81]/10 border-[#312E81]/25 text-[#312E81] dark:bg-indigo-950/60 dark:text-indigo-300"
                                                        : "bg-muted border-border/80 text-muted-foreground"
                                                )}
                                            >
                                                {m.is_staff_reply ? <ShieldCheck size={15} /> : <UserIcon size={15} />}
                                            </div>
                                            <div className="flex-1 min-w-0 space-y-1.5">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-xs font-bold text-[#312E81] dark:text-indigo-300">
                                                        {m.is_staff_reply ? "Company Support" : m.sender_name || "Hostel Owner"}
                                                    </span>
                                                    <span className="text-[11px] text-muted-foreground shrink-0">
                                                        {formatRelativeTime(m.created_at)}
                                                    </span>
                                                </div>
                                                <p className="text-xs sm:text-[13px] text-foreground/90 leading-relaxed whitespace-pre-wrap">
                                                    {m.body}
                                                </p>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>

                            {/* Reply Box for Open Tickets */}
                            {activeThread.status === "open" && (
                                <div className="p-4 sm:px-6 border-t border-border/60 bg-muted/20">
                                    {showReplyBox ? (
                                        <form onSubmit={handleSendReply} className="flex items-center gap-2">
                                            <Input
                                                type="text"
                                                value={replyBody}
                                                onChange={(e) => setReplyBody(e.target.value)}
                                                placeholder="Write your reply to company support..."
                                                className="flex-1 h-9 text-xs rounded-md border-border/80 bg-background shadow-none"
                                            />
                                            <Button
                                                type="submit"
                                                size="sm"
                                                disabled={sendMessageMutation.isPending || !replyBody.trim()}
                                                className="h-9 px-4 rounded-md bg-[#312E81] hover:bg-[#1E1B4B] text-white text-xs font-semibold gap-1.5 cursor-pointer"
                                            >
                                                <Send size={13} />
                                                <span>Send Reply</span>
                                            </Button>
                                        </form>
                                    ) : (
                                        <div className="flex justify-end">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() => setShowReplyBox(true)}
                                                className="h-8 px-3.5 text-xs font-semibold rounded-md gap-1.5 cursor-pointer"
                                            >
                                                <Reply size={13} />
                                                <span>Reply</span>
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </Card>

                        {activeThread.status !== "open" && (
                            <p className="text-xs text-muted-foreground px-1">
                                This query has been marked closed. If you need further help, please{" "}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedThreadId(null);
                                        setIsRaiseOpen(true);
                                    }}
                                    className="text-[#312E81] dark:text-indigo-400 font-medium hover:underline cursor-pointer"
                                >
                                    create a new query
                                </button>
                                .
                            </p>
                        )}
                    </div>
                ) : (
                    <div className="space-y-5">
                        {/* Top Action Row */}
                        <div className="flex items-center justify-between gap-3">
                            <button
                                type="button"
                                onClick={() => setShowOpenQueries((v) => !v)}
                                className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground cursor-pointer"
                            >
                                <span>Open queries ({openThreads.length})</span>
                                {showOpenQueries ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                            </button>

                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setIsRaiseOpen(true)}
                                className="h-8.5 px-3.5 text-xs font-semibold rounded-md border-border/80 bg-background hover:bg-muted text-foreground gap-1.5 cursor-pointer shadow-2xs"
                            >
                                <Plus size={13} />
                                <span>Raise New Query</span>
                            </Button>
                        </div>

                        {isThreadsLoading ? (
                            <p className="text-xs text-muted-foreground py-4">Loading queries...</p>
                        ) : (
                            <>
                                {showOpenQueries && (
                                    <div className="space-y-3">
                                        {openThreads.length === 0 ? (
                                            <div className="rounded-xl border border-dashed border-border/80 bg-card/50 p-7 text-center text-xs text-muted-foreground">
                                                No open queries. Click <strong>+ Raise New Query</strong> if you need help from the company.
                                            </div>
                                        ) : (
                                            openThreads.map(renderQueryCard)
                                        )}
                                    </div>
                                )}

                                {closedThreads.length > 0 && (
                                    <div className="space-y-3 pt-2">
                                        <button
                                            type="button"
                                            onClick={() => setShowClosedQueries((v) => !v)}
                                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground cursor-pointer"
                                        >
                                            <span>Closed queries ({closedThreads.length})</span>
                                            {showClosedQueries ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                                        </button>

                                        {showClosedQueries && (
                                            <div className="space-y-3">
                                                {closedThreads.map(renderQueryCard)}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                )}

                {/* 3. Frequently Asked Questions (Below, centered) */}
                {!selectedThreadId && !isRaiseOpen && (
                    <Card className="border border-border/80 rounded-xl bg-card shadow-2xs overflow-hidden">
                        <div className="p-4 sm:px-5 border-b border-border/80 bg-muted/25 flex items-center gap-2">
                            <AlertCircle size={15} className="text-[#312E81] dark:text-indigo-400" />
                            <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">
                                Frequently Asked Questions
                            </h2>
                        </div>
                        <CardContent className="p-4 sm:p-5 space-y-2.5">
                            {faqs.map((faq, idx) => {
                                const isOpen = openFaq === idx;
                                return (
                                    <div
                                        key={idx}
                                        className={cn(
                                            "border rounded-lg transition-all duration-200 overflow-hidden",
                                            isOpen ? "border-[#312E81]/40 bg-[#312E81]/[0.02]" : "border-border/70 hover:border-border"
                                        )}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => toggleFaq(idx)}
                                            className="w-full text-left px-4 py-3 flex items-center justify-between gap-4 font-semibold text-xs sm:text-sm text-foreground cursor-pointer"
                                        >
                                            <span>{faq.question}</span>
                                            <ChevronDown
                                                size={15}
                                                className={cn(
                                                    "text-muted-foreground transition-transform duration-200 shrink-0",
                                                    isOpen && "rotate-180 text-[#312E81]"
                                                )}
                                            />
                                        </button>
                                        {isOpen && (
                                            <div className="px-4 pb-3.5 text-xs text-muted-foreground leading-relaxed border-t border-border/50 pt-2.5">
                                                {faq.answer}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}
