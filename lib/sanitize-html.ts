/**
 * Lightweight, SSR-safe HTML sanitizer and text escaper for CMS/blog/legal content
 * and dynamic map popup templates.
 */

export function escapeHtml(input: unknown): string {
    return String(input ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

export function sanitizeHtml(html: string): string {
    if (!html) return "";
    return html
        // Remove executable/embedded tags and their contents
        .replace(/<\s*(script|iframe|object|embed|style|link|meta|base|form)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
        .replace(/<\s*(script|iframe|object|embed|style|link|meta|base|form)[^>]*\/?\s*>/gi, "")
        // Remove inline event handlers (onclick=, onload=, onerror=, etc.)
        .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
        // Neutralize javascript:, vbscript:, and data:text/html URIs in href/src/action
        .replace(/(href|src|action|xlink:href)\s*=\s*(['"])\s*(?:javascript|vbscript|data\s*:\s*text\/html):[\s\S]*?\2/gi, '$1=$2#$2')
        .replace(/(href|src|action|xlink:href)\s*=\s*(?:javascript|vbscript|data\s*:\s*text\/html):[^\s>]+/gi, '$1="#"');
}
