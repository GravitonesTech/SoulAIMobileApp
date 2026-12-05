/**
 * Central API endpoint definitions.
 * All API paths live here — never hardcode endpoint strings in screens or services.
 */

export const ENDPOINTS = {
  auth: {
    /** POST — Register a new user (email + password) */
    register: "/auth/register",

    /** POST — Login with email + password */
    login: "/auth/login",

    /** POST — Verify email OTP */
    verifyOtp: "/auth/verify-otp",

    /** POST — Refresh access token */
    refresh: "/auth/refresh",

    /** POST — Forgot password: send OTP to email (if eligible) */
    forgotPassword: "/auth/forgot-password",

    /** POST — Reset password using email + OTP */
    resetPassword: "/auth/reset-password",

    /** POST — Resend OTP to email */
    resendOtp: "/auth/resend-otp",

    /** POST { phone } — text a 4-digit login code (Renflair SMS) */
    sendPhoneOtp: "/auth/send-otp",

    /** POST { phone, otp } — verify the code; signs in (or creates the account) and returns tokens */
    verifyPhoneOtp: "/auth/verify-mobile-otp",

    /**
     * POST — Exchange a social provider token for an app token.
     * @param provider - "google" | "apple"
     */
    social: (provider: string) =>
      provider === "google" ? "/auth/google-login" : `/auth/${provider}`,
  },

  users: {
    /** GET / PATCH — Current authenticated user's profile */
    me: "/users/me",
    /** GET — Search user by email */
    searchUser: "/users/search-user",
    /** POST — Bulk submit assessment answers */
    assessmentSubmissionsBulk: "/users/assessments/submissions/bulk",
    /** GET — Get form completion statuses */
    assessmentStatus: "/users/assessments/status",
    /** GET — Fetch top rated therapists */
    topRatedTherapists: "/users/therapists/top-rated",
    /** GET — Fetch all therapists (with page, page_size, search_query) */
    getAllTherapists: "/users/getalltherapists",
    /** GET — Fetch specific therapist details by ID */
    therapistDetails: (id: number | string) => `/users/therapists/${id}`,
    /** GET — Fetch reviews for a specific therapist */
    reviews: (therapistId: number | string) => `/users/reviews/${therapistId}`,
    /** POST — Add a review for a therapist */
    addReview: "/users/reviews/add",
    /** GET — Fetch user appointments */
    myAppointments: "/users/appointments/my-appointments",
    /** POST — Book/create an appointment */
    bookAppointment: "/users/appointments/book",
    /** POST — Verify appointment payment */
    verifyAppointmentPayment: "/users/appointments/verify",
    /** GET — Fetch appointment pricing summary */
    appointmentPricingSummary: (therapistId: number | string) =>
      `/users/appointments/pricing-summary?therapist_id=${therapistId}`,
    /** GET — Short-lived Agora token + channel for a confirmed session (patient or therapist) */
    callToken: (id: number | string) => `/users/appointments/${id}/call-token`,
    /** POST — Cancel an appointment */
    cancelAppointment: (id: number | string) => `/users/appointments/${id}/cancel`,
    /** POST — Validate a coupon code */
    validateCoupon: "/users/coupons/validate",
    /** GET — Fetch metadata */
    metadata: "/users/metadata",
    /** GET — In-app notifications (personal + admin broadcasts) with unread_count */
    notifications: "/users/notifications/get-all-notifications",
    /** PUT — Mark one notification as read (negative id = admin broadcast) */
    markNotificationRead: (id: number | string) => `/users/notifications/${id}/mark_as_read`,
    /** PUT — Mark every notification as read */
    markAllNotificationsRead: "/users/notifications/read-all",
    /** GET / PUT — what Soul may notify them about, quiet hours, times, language */
    notifPrefs: "/users/notif/prefs",
    /** POST — the app came to the front (keeps the timezone fresh, stops pushes while they are here) */
    notifOpen: "/users/notif/open",
    /** POST — {log_id, event: opened | acted | dismissed} */
    notifEvent: "/users/notif/event",
    /** PUT — Update user device FCM token */
    updateFcmToken: "/users/user-update-fcm-token",
    /** Saved notes ("Save this" in chat): GET list / POST create */
    savedNotes: "/users/wellness/notes",
    /** DELETE — remove a saved note */
    savedNote: (id: number | string) => `/users/wellness/notes/${id}`,
    /** Mood check-ins (1-10, e.g. before/after a chat): GET (?session_id=) / POST */
    moodChecks: "/users/wellness/mood-checks",
    /** GET / DELETE — reminders Soul set (water, breaks, sleep…) */
    soulReminders: "/users/wellness/reminders",
    soulReminder: (id: number) => `/users/wellness/reminders/${id}`,
    /** "Check on me later": GET pending / POST schedule */
    checkins: "/users/wellness/checkins",
    /** DELETE — cancel a scheduled check-in */
    checkin: (id: number | string) => `/users/wellness/checkins/${id}`,
    /** POST — add a note for the therapist to an upcoming session */
    clientNote: (appointmentId: number | string) => `/users/appointments/${appointmentId}/client-note`,
    /** POST — Save payment method */
    savePaymentMethod: "/users/payments/save-payment-method",
    /** GET — Get all saved payment methods */
    getSavedPaymentMethods: "/users/payments/get-all-saved-methods",
    /** DELETE — Delete a saved payment method */
    deletePaymentMethod: (id: number | string) => `/users/payments/delete-saved-method/${id}`,
  },

  chat: {
    /** POST — Send message to AI */
    send: "/chat/chat",
    /** GET — Fetch active chat sessions */
    sessions: "/chat/sessions",
    /** GET — Retrieve session details (Chat History) */
    sessionDetails: (sessionId: string) => `/chat/sessions/${sessionId}`,
    /** POST — Fetch sound healing based on chat history */
    soundHealing: "/chat/chat/sound-healing",
    /** POST — 👍/👎 on one of Soul's replies { session_id, turn_index, rating } */
    feedback: "/chat/chat/feedback",
    /** POST — first-person summary of a chat to share with a therapist */
    summary: (sessionId: string) => `/chat/sessions/${sessionId}/summary`,
    /** POST — start a voice call with Soul (xAI token + instructions + user context) */
    voiceSession: "/chat/chat/voice/session",
    /** GET / PUT { allowed } — whether the Soul team may review this user's chats and calls */
    reviewNotice: "/chat/chat/review-notice",
    /** POST { name, arguments } — run a tool Soul asked for during a voice call */
    voiceTool: "/chat/chat/voice/tool",
    /** POST — after a call, let Soul remember it { call_id, lines } */
    voiceTranscript: "/chat/chat/voice/transcript",
    /** GET / PUT { profile?, enabled? } / DELETE — what Soul remembers about the user */
    memory: "/chat/chat/memory",
    /** POST { session_id } — update memory when leaving a chat */
    memoryRefresh: "/chat/chat/memory/refresh",
    /** DELETE — forget one conversation */
    memoryConversation: (sessionId: string) => `/chat/chat/memory/conversations/${encodeURIComponent(sessionId)}`,
    /** POST — Create a new group chat */
    createGroup: "/chat/group-chat/create",
    /** GET — Fetch all groups the user belongs to */
    myGroups: "/chat/group-chat/my-groups",
    /** POST — Respond to group chat invitation (accept/reject) */
    respondGroupInvite: (groupId: string) => `/chat/group-chat/${groupId}/respond`,
  },
  master: {
    /** GET — Fetch available therapies */
    therapies: "/master/therapies",
    /** GET — Fetch standard clinical assessment forms */
    assessmentForms: "/master/assessments/forms",
    /** GET — Fetch sound categories */
    soundCategories: "/master/sound-categories",
    /** GET — Fetch sound subcategories */
    soundSubcategories: "/master/sound-subcategories",
    /** GET — Fetch sounds for a specific category */
    categorySounds: (id: number | string) => `/master/sound-categories/${id}/sounds`,
    /** GET — Fetch breathing patterns */
    breathingPatterns: "/master/breathing/patterns",
    /** GET — Fetch all FAQs */
    getAllFaqs: "/master/get-all-faqs",
    /** GET — Fetch all SOS contacts */
    getAllSosContacts: "/master/get-all-sos-contacts",
    /** GET — Fetch Razorpay public key */
    razorpayKey: "/master/settings/razorpay-key",
  },
} as const;
