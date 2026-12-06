/**
 * ------------------------------------------------------------------
 * 1. SUPABASE INITIALIZATION (Lazy & Safe)
 * ------------------------------------------------------------------
 */
const SUPABASE_URL = 'https://ihuhkwttcdtqhnyiqfbw.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_Opj9kLRtDMLctX1rsOPngg_9wzVSILs';

let _supabaseInstance = null;

function getSupabaseClient() {
    if (_supabaseInstance) return _supabaseInstance;

    if (window.supabase && typeof window.supabase.createClient === 'function') {
        _supabaseInstance = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    } else {
        console.error("Supabase CDN script is not loaded or available yet.");
    }
    
    return _supabaseInstance;
}

/**
 * Fort Mart Core Single-Page Application Application State Machine Archetype
 */

// Global App State Data Layer Initialization
let APP_STATE = {
    deviceMode: 'laptop', // runtime options: 'laptop' | 'phone'
    currentUser: null,    // operational profile object reference mapping
    activeViewPage: 'home',
    navbarExpanded: true,
    categoryDrawerOpen: false,
    currentSelectedCategory: 'Trending',
    searchQuery: '',
    chatConfiguration: {
        notificationsEnabled: true,
        autoReplyEnabled: false,
        autoReplyMessageText: "Thank you for contacting us. We will evaluate your query and message you shortly.",
        autoDownloadEnabled: false
    },
    activeChatTargetUserHash: null,
    selectedMessageNodesCollection: [],
    fortAiActiveTaggedProductObject: null,
    activeReplyToMessage: null,    
    activeAttachedProduct: null,   
};

// Platform Default Core Mock Database Entities Baseline Arrays 
let SYSTEM_DATABASE = {
    users: [],
    products: [],
    chats: [],
    platformFeedback: [],
    networkSuiteEntities: []
};

// Ensure leaderboard array structure exists within system storage layers
if (!SYSTEM_DATABASE.pinnedLeaderboard) {
    SYSTEM_DATABASE.pinnedLeaderboard = []; // Max 20 slots containing product 'pid' strings
}

const FILE_COOKIE_PREFIX = "fort_mart_cookie_";

function setSecureAuthCookie(name, value, days) {
    const protocol = window.location.protocol;
    const stringValue = value === null || value === undefined ? "" : String(value);

    if (protocol !== "http:" && protocol !== "https:") {
        try {
            if (stringValue) {
                localStorage.setItem(FILE_COOKIE_PREFIX + name, stringValue);
            } else {
                localStorage.removeItem(FILE_COOKIE_PREFIX + name);
            }
        } catch (err) {
            console.warn("Local storage fallback failed:", err);
        }
        return;
    }

    let expires = "";
    if (typeof days === "number" && !Number.isNaN(days)) {
        const date = new Date();
        date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
        expires = "; expires=" + date.toUTCString();
    }

    let cookieString = `${name}=${encodeURIComponent(stringValue)}${expires}; path=/`;
    if (protocol === "https:") {
        cookieString += "; Secure; SameSite=Strict";
    } else {
        cookieString += "; SameSite=Lax";
    }
    document.cookie = cookieString;
}

function getSecureAuthCookie(name) {
    const protocol = window.location.protocol;
    if (protocol !== "http:" && protocol !== "https:") {
        try {
            return localStorage.getItem(FILE_COOKIE_PREFIX + name);
        } catch (err) {
            return null;
        }
    }

    const nameEQ = name + "=";
    const parts = document.cookie.split(";");
    for (let i = 0; i < parts.length; i++) {
        let c = parts[i].trim();
        if (c.indexOf(nameEQ) === 0) {
            return decodeURIComponent(c.substring(nameEQ.length));
        }
    }
    return null;
}

function eraseSecureAuthCookie(name) {
    try {
        localStorage.removeItem(FILE_COOKIE_PREFIX + name);
        localStorage.removeItem("fort_mart_cookie_fallback_uid");
    } catch (err) {
        // Ignore storage errors
    }

    const sameSiteAttr = window.location.protocol === "https:" ? "; SameSite=Strict; Secure" : "; SameSite=Lax";
    document.cookie = `${name}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT${sameSiteAttr}`;
}

/**
 * Persists and commits state updates across database abstraction wrappers
 */
function administrativeSaveAndRefreshDisplay(activeProductId = null) {
    if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
        syncPlatformDatabaseStateToWebStorage();
    } else if (typeof commitDatabasesStateToLocalStorage === "function") {
        commitDatabasesStateToLocalStorage();
    }
    
    // Refresh display elements instantly
    renderMarketplaceProductsDisplayLoop();
    
    // Re-render open modal windows to accurately update contextual status layouts
    if (activeProductId) {
        launchComprehensiveProductSpecificationsExpandedModalView(activeProductId);
    }
}

async function uploadProductImageToSupabaseStorage(fileOrDataUrl, filenamePrefix = 'product') {
    if (!fileOrDataUrl) return "";
    const client = getSupabaseClient();
    if (!client) return "";

    let fileBody = fileOrDataUrl;
    if (typeof fileOrDataUrl === 'string' && fileOrDataUrl.startsWith('data:')) {
        const parts = fileOrDataUrl.split(';');
        const contentType = parts[0].replace('data:', '') || 'image/jpeg';
        const base64Part = parts.find(p => p.startsWith('base64,'));
        const base64Data = base64Part ? base64Part.replace('base64,', '') : '';
        const byteCharacters = atob(base64Data);
        const byteArray = new Uint8Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteArray[i] = byteCharacters.charCodeAt(i);
        }
        fileBody = new Blob([byteArray], { type: contentType });
    }

    const filePath = `products/${filenamePrefix}_${Date.now()}.jpg`;
    const { error: uploadError } = await client.storage
        .from('product-images')
        .upload(filePath, fileBody, { contentType: 'image/jpeg', upsert: true });

    if (uploadError) {
        console.error("Product image upload failed:", uploadError.message);
        return "";
    }

    const { data: publicUrlData } = client.storage
        .from('product-images')
        .getPublicUrl(filePath);

    return publicUrlData ? publicUrlData.publicUrl : "";
}

// Local Storage Baseline State Synchronization Functions
/**
 * ------------------------------------------------------------------
 * PLATFORM DATABASE STATE SYNCHRONIZATION (SUPABASE MIGRATION)
 * ------------------------------------------------------------------
 */

// Save or sync platform database states to Supabase tables
async function syncPlatformDatabaseStateToWebStorage() {
    // If you are managing user states, sync the current active user or records to Supabase.
    // For general local fallback, you can still keep a small localStorage marker if needed:
    localStorage.setItem("FORT_MART_DB_SYNCHRONIZED", "true");
}

// Load platform database state asynchronously from Supabase tables
async function loadPlatformDatabaseStateFromWebStorage() {
    const db = getSupabaseClient();
    if (!db) {
        console.error("Supabase client is not ready yet.");
        return;
    }

    const fallbackAutoReplyMessage =
        typeof DEFAULT_AUTO_REPLY_MESSAGE === "string" && DEFAULT_AUTO_REPLY_MESSAGE.trim().length > 0
            ? DEFAULT_AUTO_REPLY_MESSAGE.trim()
            : "Thank you for contacting us. We will evaluate your query and message you shortly.";

    try {
        // Fetch users table from Supabase using the local 'db' client
        const { data: usersData, error: usersError } = await db
            .from("users")
            .select("*");

        if (usersError) {
            console.error("Error loading users from Supabase:", usersError.message);
            return;
        }

        if (usersData) {
            // Map database records back to your SYSTEM_DATABASE structure
            SYSTEM_DATABASE.users = usersData.map(record => ({
                ...record,
                identityName: record.identity_name,
                accountType: record.account_type,
                dialingCode: record.dialing_code,
                identifierText: record.identifier_text,
                secretKey: record.secret_key,
                businessName: record.business_name,
                businessInfo: record.business_info,
                autoReplyEnabled: Boolean(record.auto_reply_enabled ?? record.autoReplyEnabled ?? false),
                autoReplyMessageText: record.auto_reply_message_text || record.autoReplyMessageText || fallbackAutoReplyMessage
            }));
        }

        // Optional: add additional table fetches here as your app scales
        // const { data: productsData } = await db.from('products').select('*');
        // if (productsData) { SYSTEM_DATABASE.products = productsData; }

    } catch (err) {
        console.error("Unexpected error loading state from Supabase:", err);
    }
}

// System Init Bootstrap Hooks Lifecycle Engine Activation Loop
window.addEventListener("DOMContentLoaded", async () => {
    // 1. Hydrate users first so cookie session lookup has real user records
    if (typeof loadPlatformDatabaseStateFromWebStorage === "function") {
        await loadPlatformDatabaseStateFromWebStorage();
    }

    // 2. Restore session from cookie / fallback now that users are loaded
    if (typeof triggerAuthenticationModalSequence === "function") {
        await triggerAuthenticationModalSequence();
    }

    // 3. Render initial UI immediately
    if (typeof renderMarketplaceProductsDisplayLoop === "function") {
        renderMarketplaceProductsDisplayLoop();
    }
    if (typeof renderAccountInventoryLedgerManagementDashboardGrid === "function") {
        renderAccountInventoryLedgerManagementDashboardGrid();
    }
    if (typeof buildCategoryRibbonFilterInterfaceElements === "function") {
        buildCategoryRibbonFilterInterfaceElements();
    }

    // 4. Hydrate remaining tables/slots in background
    Promise.allSettled([
        typeof loadLeaderboardFromSupabase === "function" ? loadLeaderboardFromSupabase() : Promise.resolve(),
        typeof loadAdminSlotFromSupabase === "function" ? loadAdminSlotFromSupabase() : Promise.resolve(),
        typeof hydrateProductsCacheFromSupabase === "function" ? hydrateProductsCacheFromSupabase() : Promise.resolve()
    ]).then(() => {
        if (typeof renderMarketplaceProductsDisplayLoop === "function") {
            renderMarketplaceProductsDisplayLoop();
        }
        if (typeof renderAccountInventoryLedgerManagementDashboardGrid === "function") {
            renderAccountInventoryLedgerManagementDashboardGrid();
        }
        if (typeof renderAdminDashboardMetricsCounters === "function") {
            renderAdminDashboardMetricsCounters();
        }
    });

    if (typeof handleProductUrlRouting === "function") {
        handleProductUrlRouting();
    }
});

async function hydrateProductsCacheFromSupabase() {
    const db = getSupabaseClient();
    if (!db) return;

    const { data, error } = await db
        .from("products")
        .select("*");

    if (error) {
        console.error("Failed to hydrate products cache from Supabase:", error.message);
        return;
    }

    if (data) {
        SYSTEM_DATABASE.products = data.map(item => ({
            ...item,
            pid: item.pid || item.id,
            ownerUid: item.owner_uid || item.ownerUid,
            name: item.name || item.title,
            info: item.info || item.description,
            coverPhoto: item.image_url || item.coverPhoto || "assets/placeholder-product.png",
            clickCount: item.click_count || item.clicks || 0,
            aiInfo: item.ai_info || item.aiInfo, 
            country: item.country || 'Nigeria'
        }));
    }
}


let _chatRealtimeChannel = null;

async function uploadChatAttachmentToSupabaseStorage(fileOrDataUrl, filename = 'attachment') {
    const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
    if (!db || !fileOrDataUrl) return "";

    let fileBody = fileOrDataUrl;
    let contentType = "application/octet-stream";

    if (typeof fileOrDataUrl === "string" && fileOrDataUrl.startsWith("data:")) {
        const parts = fileOrDataUrl.split(";");
        contentType = parts[0].replace("data:", "") || contentType;
        const base64Part = parts.find(p => p.startsWith("base64,"));
        const base64Data = base64Part ? base64Part.replace("base64,", "") : "";
        const byteCharacters = atob(base64Data);
        const byteArray = new Uint8Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteArray[i] = byteCharacters.charCodeAt(i);
        }
        fileBody = new Blob([byteArray], { type: contentType });
    } else if (fileOrDataUrl instanceof File) {
        contentType = fileOrDataUrl.type || contentType;
    }

    const safeName = String(filename).replace(/[^a-zA-Z0-9._-]/g, "_");
    const filePath = `chat_files/${Date.now()}_${safeName}`;

    const { error: uploadError } = await db.storage
        .from("chat-attachments")
        .upload(filePath, fileBody, { contentType, upsert: false });

    if (uploadError) {
        console.error("Chat attachment upload failed:", uploadError.message);
        return "";
    }

    const { data: publicUrlData } = db.storage
        .from("chat-attachments")
        .getPublicUrl(filePath);

    const publicUrl = publicUrlData ? publicUrlData.publicUrl : "";
    if (!publicUrl) return "";

    const urlWithPath = new String(publicUrl);
    urlWithPath.path = filePath;
    return urlWithPath;
}


async function hydrateChatsFromSupabase() {
    const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
    const currentUid = APP_STATE?.currentUser?.uid || APP_STATE?.currentUser?.id;
    if (!db || !currentUid) return;

    try {
        const { data: threads, error: threadErr } = await db
            .from("chat_threads")
            .select("*")
            .contains("participants", [currentUid]);

        if (threadErr) {
            console.error("Error loading chat_threads:", threadErr.message);
            return;
        }

        const threadList = threads || [];
        const threadIds = threadList.map(t => t.chat_id || t.id).filter(Boolean);

        let messages = [];
        if (threadIds.length > 0) {
            const { data: msgRows, error: msgErr } = await db
                .from("chat_messages")
                .select("*")
                .in("chat_id", threadIds)
                .order("created_at", { ascending: true })
                .order("mid", { ascending: true });

            if (msgErr) {
                console.error("Error loading chat_messages:", msgErr.message);
                return;
            }
            messages = msgRows || [];
        }

        SYSTEM_DATABASE.chats = threadList.map(t => {
            const cid = t.chat_id || t.id;
            const participants = Array.isArray(t.participants) ? t.participants.map(String) : [];
            const threadMsgs = messages
                .filter(m => String(m.chat_id) === String(cid))
                .map(m => ({
                    mid: String(m.mid ?? m.id),
                    senderUid: String(m.sender_uid ?? m.senderId ?? ""),
                    text: m.text ?? m.body ?? "",
                    createdAt: m.created_at,
                    timestamp: m.display_timestamp || "",
                    isFile: Boolean(m.is_file),
                    isImage: Boolean(m.is_image),
                    isVideo: Boolean(m.is_video),
                    fileUrl: m.file_url || "",
                    filePath: m.file_path || "",
                    deletedBy: Array.isArray(m.deleted_by) ? m.deleted_by.map(String) : [],
                    isDeletedForAll: Boolean(m.is_deleted_for_all),
                    seenBy: Array.isArray(m.seen_by) ? m.seen_by.map(String) : [],
                    seenAt: m.seen_at || null,
                    replyTo: m.reply_to || null,                 
                    attachedProduct: m.attached_product || null, 
                }));

            return {
                chatId: cid,
                dynamicParticipants: participants,
                messageLog: threadMsgs
            };
        });

        if (APP_STATE.activeViewPage === "messages") {
            renderUserConversationsLogRoster();
            if (APP_STATE.activeChatTargetUserHash) {
                refreshMessengerActiveStreamBubblesDisplayList();
            }
        }
    } catch (err) {
        console.error("Unexpected error hydrating chats:", err);
    }
}
 
function parseJsonIfString(val, fallback = null) {
    if (!val) return fallback;
    if (typeof val === "string") {
        try { return JSON.parse(val); } catch { return fallback; }
    }
    return val;
}

function mapRealtimeMessageRow(row) {
    return {
        mid: String(row.mid ?? row.id),
        senderUid: String(row.sender_uid ?? row.senderId ?? ""),
        text: row.text ?? row.body ?? "",
        createdAt: row.created_at,
        timestamp: row.display_timestamp || "",
        isFile: Boolean(row.is_file),
        isImage: Boolean(row.is_image),
        isVideo: Boolean(row.is_video),
        fileUrl: row.file_url || "",
        filePath: row.file_path || "",
        deletedBy: Array.isArray(row.deleted_by) ? row.deleted_by.map(String) : [],
        isDeletedForAll: Boolean(row.is_deleted_for_all),
        seenBy: Array.isArray(row.seen_by) ? row.seen_by.map(String) : [],
        seenAt: row.seen_at || null,
        replyTo: parseJsonIfString(row.reply_to, null),
        attachedProduct: parseJsonIfString(row.attached_product, null)
    };
}

async function handleRealtimeMessageUpdate(row) {
    if (!row || !row.chat_id) return;
    const currentUid = String(APP_STATE?.currentUser?.uid || APP_STATE?.currentUser?.id || "");
    if (!currentUid) return;

    let thread = (SYSTEM_DATABASE.chats || []).find(
        c => String(c.chatId) === String(row.chat_id)
    );

    if (!thread) {
        await hydrateChatsFromSupabase();
        thread = (SYSTEM_DATABASE.chats || []).find(
            c => String(c.chatId) === String(row.chat_id)
        );
        if (!thread) return;
    }

    const mapped = mapRealtimeMessageRow(row);
    const idx = thread.messageLog.findIndex(m => String(m.mid) === mapped.mid);
    if (idx !== -1) {
        thread.messageLog[idx] = { ...thread.messageLog[idx], ...mapped };
    } else {
        thread.messageLog.push(mapped);
    }

    const isViewingThisThread =
        APP_STATE.activeViewPage === "messages" &&
        String(APP_STATE.activeChatTargetUserHash) === String(mapped.senderUid);

    if (mapped.senderUid !== currentUid) {
        if (isViewingThisThread && typeof syncSeenStatusForActiveThread === "function") {
            await syncSeenStatusForActiveThread(thread);
        } else if (APP_STATE.activeViewPage === "messages" && typeof renderUserConversationsLogRoster === "function") {
            renderUserConversationsLogRoster();
        }
    }

    if (APP_STATE.activeViewPage === "messages") {
        if (typeof renderUserConversationsLogRoster === "function") {
            renderUserConversationsLogRoster();
        }
        if (typeof refreshMessengerActiveStreamBubblesDisplayList === "function") {
            refreshMessengerActiveStreamBubblesDisplayList();
        }
    }
}

function subscribeToRealtimeChats() {
    const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
    if (!db || typeof db.channel !== "function") return;

    if (_chatRealtimeChannel) {
        db.removeChannel(_chatRealtimeChannel);
        _chatRealtimeChannel = null;
    }

    _chatRealtimeChannel = db
        .channel("fort-mart-live-chats")
        .on(
            "postgres_changes",
            { event: "INSERT", schema: "public", table: "chat_messages" },
            payload => {
                handleRealtimeMessageUpdate(payload.new);
            }
        )
        .on(
            "postgres_changes",
            { event: "UPDATE", schema: "public", table: "chat_messages" },
            payload => {
                handleRealtimeMessageUpdate(payload.new);
            }
        )
        .on(
            "postgres_changes",
            { event: "DELETE", schema: "public", table: "chat_messages" },
            async () => {
                await hydrateChatsFromSupabase();
            }
        )
        .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "chat_threads" },
            async () => {
                await hydrateChatsFromSupabase();
            }
        )
        .subscribe();
}

/**
 * Structural Architecture, Layout & View Rendering Module Engines
 */
function toggleSideDrawer() {
    const drawerNode = document.getElementById("side-drawer");
    
    // Check screen width instead of a manual state
    if (window.innerWidth <= 1024) {
        drawerNode.classList.toggle("active-phone-drawer");
    } else {
        drawerNode.classList.toggle("closed");
    }
}

// Close phone responsive side layouts drawer automatically upon completion
if (window.innerWidth <= 1024) {
    const sideDrawer = document.getElementById("side-drawer");
    if (sideDrawer) sideDrawer.classList.remove("active-phone-drawer");
}

// Mapping table for page titles
const PAGE_TITLES = {
    'home': 'Home | Fort Mart',
    'messages': 'Messages | Fort Mart',
    'prompt-workspace-aipage': 'Fort AI Assitant | Fort Mart',
    'my-account': 'My Account | Fort Mart',
    'admin-dashboard': 'Admin Dashboard | Fort Mart'
};

function navigateToPage(targetPageId) {
    // Intercept Gate: Require validation state before access maps logic blocks
    if(!APP_STATE.currentUser && targetPageId !== 'home') {
        triggerAuthenticationModalSequence();
        return;
    }
    
    // Hide all architectural pages views nodes
    document.querySelectorAll(".view-page").forEach(page => {
        page.classList.add("hidden-view");
        page.classList.remove("active-view");
    });
    
    const targetedPageElement = document.getElementById(`page-${targetPageId}`);
    if(targetedPageElement) {
        targetedPageElement.classList.add("active-view");
        targetedPageElement.classList.remove("hidden-view");
        APP_STATE.activeViewPage = targetPageId;
    }

    // Update document title dynamically
    document.title = PAGE_TITLES[targetPageId] || 'Fort Mart';
    
    // Close phone responsive side layouts drawer automatically upon completion
    if (window.innerWidth <= 1024) {
        const sideDrawer = document.getElementById("side-drawer");
        if (sideDrawer) sideDrawer.classList.remove("active-phone-drawer");
    }
    
    // Update structural layouts dynamically based on sub page scopes
    const searchBarPlaceholder = document.getElementById("global-search-bar");
    if(targetPageId === 'home') {
        searchBarPlaceholder.placeholder = "Search Products……";
    } else if (targetPageId === 'messages') {
        searchBarPlaceholder.placeholder = "Search Chats……";
        renderUserConversationsLogRoster();
        if (typeof hydrateChatsFromSupabase === "function") {
            hydrateChatsFromSupabase();
        }
    } else if(targetPageId === 'my-account') {
        searchBarPlaceholder.placeholder = "Search Settings……";
        initializeProfileDetailsAccountManagementFieldsValues();
    } else if(targetPageId === 'prompt-workspace-aipage') {
        initPromptWorkspacePage();
    } else if (targetPageId === 'admin-dashboard') {
        searchBarPlaceholder.placeholder = "Search Users.....";
        const timeframeSelect = document.getElementById("admin-analytics-timeframe");
        if (timeframeSelect) {
            timeframeSelect.value = "All";
        }
        if (typeof renderAdminDashboardMetricsCounters === "function") {
            renderAdminDashboardMetricsCounters();
        }
        if (typeof recalculateSystemAnalyticalMetricsSummary === "function") {
            recalculateSystemAnalyticalMetricsSummary("All");
        }
        renderAdminUsersManagementList();
    } 
}

/**
 * Complete Universal Modal Step-Workflow Lifecycle Framework Management Core
 */
function displayConfirmationModalOverlayAction(messageStringText, callbackFunctionReference) {
    const confirmModalNode = document.getElementById("confirm-modal");
    document.getElementById("confirm-modal-text").innerText = messageStringText;
    confirmModalNode.classList.add("active");
    
    const yesButtonNode = document.getElementById("confirm-yes-btn");
    const noButtonNode = document.getElementById("confirm-no-btn");

    const cleanYesNode = yesButtonNode.cloneNode(true);
    const cleanNoNode = noButtonNode.cloneNode(true);
    yesButtonNode.parentNode.replaceChild(cleanYesNode, yesButtonNode);
    noButtonNode.parentNode.replaceChild(cleanNoNode, noButtonNode);

    cleanYesNode.addEventListener("click", () => {
        confirmModalNode.classList.remove("active");
        callbackFunctionReference();
    });
    cleanNoNode.addEventListener("click", () => {
        confirmModalNode.classList.remove("active");
    });
}

// 1. Closes the main modal directly
function closeActiveModalDirectly(modalElementId) {
    const modalNode = document.getElementById(modalElementId);
    if (modalNode) {
        modalNode.classList.remove("active");
    }
}

// 2. Initiates the confirmation flow
function closeActiveModalWithConfirmationFlow(modalElementId) {
    displayConfirmationModalOverlayAction(
        "Are you sure you want to exit this window? Progress or entered structural fields changes may be permanently lost.", 
        () => {
            // This is the callback that runs ONLY when "Yes" is clicked
            closeActiveModalDirectly(modalElementId);
        }
    );
}

// 3. The confirmation handler (Make sure your function looks like this)
function displayConfirmationModalOverlayAction(message, onConfirmCallback) {
    const confirmModal = document.getElementById("confirmationModal");
    const confirmMessage = document.getElementById("confirmationMessage");
    const yesButton = document.getElementById("confirmYesBtn");
    const noButton = document.getElementById("confirmNoBtn");

    if (!confirmModal || !confirmMessage || !yesButton || !noButton) {
        console.error("Confirmation modal DOM elements missing.");
        return;
    }

    // Set the dynamic warning message
    confirmMessage.textContent = message;

    // Show the confirmation modal
    confirmModal.classList.add("active");

    // Clean up old event listeners to prevent duplicate triggers
    const newYesButton = yesButton.cloneNode(true);
    const newNoButton = noButton.cloneNode(true);
    yesButton.parentNode.replaceChild(newYesButton, yesButton);
    noButton.parentNode.replaceChild(newNoButton, noButton);

    // YES Flow: Run the callback (close main modal) and hide confirmation
    newYesButton.addEventListener("click", () => {
        onConfirmCallback(); 
        confirmModal.classList.remove("active");
    });

    // NO Flow: Just hide the confirmation modal, leaving the main modal open
    newNoButton.addEventListener("click", () => {
        confirmModal.classList.remove("active");
    });
}

/**
 * =========================================================================
 * COMPLETE USER ACCOUNTS AUTHENTICATION FLOW SUBSYSTEM (COOKIE MODIFIED)
 * =========================================================================
 */

/**
 * REPLACED: Updated Authentication Sequence initializing directly via Cookies
 * completely bypassing the legacy "Continue As" choice workflow.
 */
/**
 * Authentication Sequence initializing via Cookies with a Local Storage fallback for file:// protocols
 */
async function triggerAuthenticationModalSequence() {
    try {
        let savedUid = getSecureAuthCookie("fort_mart_logged_uid");
        if (!savedUid) {
            savedUid = localStorage.getItem("fort_mart_cookie_fallback_uid");
        }

        if (savedUid) {
            let accountRecordMatch = Array.isArray(SYSTEM_DATABASE?.users)
                ? SYSTEM_DATABASE.users.find(u => String(u.uid) === String(savedUid))
                : null;

            const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
            if (!accountRecordMatch && db) {
                const { data, error } = await db
                    .from("users")
                    .select("*")
                    .eq("uid", savedUid)
                    .maybeSingle();

                if (!error && data) {
                    accountRecordMatch = {
                        ...data,
                        identityName: data.identity_name,
                        accountType: data.account_type,
                        dialingCode: data.dialing_code,
                        identifierText: data.identifier_text,
                        secretKey: data.secret_key,
                        businessName: data.business_name,
                        businessInfo: data.business_info
                    };
                }
            }

            if (accountRecordMatch) {
                finalizeSuccessfulAuthenticationSequence(accountRecordMatch);
                return;
            } else {
                eraseSecureAuthCookie("fort_mart_logged_uid");
                localStorage.removeItem("fort_mart_cookie_fallback_uid");
            }
        }
    } catch (e) {
        console.error("Authentication initialization exception context:", e);
    }

    renderSignInModalStepContentLayout();
    const authModal = document.getElementById("auth-modal");
    if (authModal) authModal.classList.add("active");
}

/**
 * Renders the default Sign-In interface view inside the authentication modal target wrapper
 */
function renderSignInModalStepContentLayout() {
    const wrapperTargetNode = document.getElementById("auth-modal-content");
    wrapperTargetNode.innerHTML = `
        <h2>Sign In to Fort Mart</h2>
        <div class="form-input-container">
            <label>Select Preferred Location:</label>
            <select id="auth-signin-country" class="form-field-control">
                <option value="Nigeria|+234">Nigeria (+234)</option>
            </select>
        </div>
      
        <div class="form-input-container">
            <label>Input Registered Email Address:</label>
            <input type="text" name="email" id="auth-signin-identifier" class="form-field-control" placeholder="Input registered email address:">
            <div id="err-signin-identifier" class="text-danger-alert hidden-node"></div>
        </div>
        <div class="form-input-container">
            <label>Account Password:</label>
         
            <input type="password" id="auth-signin-password" class="form-field-control" placeholder="Enter password">
            <div id="err-signin-password" class="text-danger-alert hidden-node"></div>
        </div>

        <div style="margin-top: 6px; display: flex; align-items: center; gap: 6px;">
            <input type="checkbox" id="chk-signin-showpass" onchange="toggleFormPasswordFieldVisibility(this, 'auth-signin-password')">
            <label for="chk-signin-showpass" style="font-size: 0.8rem; font-weight: 400; cursor: pointer; user-select: none;">Show Password</label>            
        </div>

        <div style="margin-top: 6px; display: flex; align-items: center; gap: 6px;">
            <input type="checkbox" id="chk-signin-rememberme">
            <label for="chk-signin-rememberme" style="font-size: 0.8rem; font-weight: 400; cursor: pointer; user-select: none;">Remember Me</label>            
        </div>

        <div class="text-center margin-top-xs">
            <span style="color:var(--fort-blue-light); cursor:pointer; font-size:0.9rem;" onclick="renderForgotPasswordModalWorkflow()">Forgot Password?</span>
        </div>
        <div class="btn-group">
            <button onclick="closeActiveModalDirectly('auth-modal')" class="btn-gray">Cancel</button>
            <button onclick="executeAccountSignInAuthenticationRequest()" class="btn-blue">Sign In</button>
        </div>
        <div class="text-center margin-top-sm" style="font-size:0.9rem;">
            <span>Don't have an account? </span><strong style="color:var(--fort-blue-light); cursor:pointer;" onclick="renderSignUpModalWizardStepOne()">Sign up</strong>
        </div>
    `;
}

/**
 * Utility helper toggling clear-text/password field visibility states dynamically
 */
function toggleFormPasswordFieldVisibility(checkboxElement, targetPasswordFieldId) {
    const passwordField = document.getElementById(targetPasswordFieldId);
    if (passwordField) {
        passwordField.type = checkboxElement.checked ? "text" : "password";
    }
}

/**
 * ------------------------------------------------------------------
 * 3. SIGN-IN WORKFLOW
 * ------------------------------------------------------------------
 */
async function executeAccountSignInAuthenticationRequest() {
    const db = getSupabaseClient();
    if (!db) {
        console.error("Supabase client is not ready yet.");
        return;
    }

    const fallbackAutoReplyMessage =
        typeof DEFAULT_AUTO_REPLY_MESSAGE === "string" && DEFAULT_AUTO_REPLY_MESSAGE.trim().length > 0
            ? DEFAULT_AUTO_REPLY_MESSAGE.trim()
            : "Thank you for contacting us. We will evaluate your query and message you shortly.";

    const countryRawValue = document.getElementById("auth-signin-country").value.split("|");
    const dialingCode = countryRawValue[1];
    const identifierInput = document.getElementById("auth-signin-identifier").value.trim();
    const passwordInput = document.getElementById("auth-signin-password").value;

    const errIdNode = document.getElementById("err-signin-identifier");
    const errPassNode = document.getElementById("err-signin-password");
    errIdNode.classList.add("hidden-node");
    errPassNode.classList.add("hidden-node");

    // Query user record directly from Supabase 'users' table using the local 'db' client
    const { data: dbUsers, error: queryError } = await db
        .from("users")
        .select("*")
        .eq("dialing_code", dialingCode)
        .ilike("identifier_text", identifierInput);

    if (queryError || !dbUsers || dbUsers.length === 0) {
        errIdNode.innerText = "No registered matching account found for specified credentials.";
        errIdNode.classList.remove("hidden-node");
        return;
    }

    const accountRecordMatch = dbUsers[0];

    // Verify secret key matching password
    if (accountRecordMatch.secret_key !== passwordInput) {
        errPassNode.innerText = "Incorrect Password.";
        errPassNode.classList.remove("hidden-node");
        return;
    }

    const autoReplyEnabled = Boolean(
        accountRecordMatch.auto_reply_enabled ?? accountRecordMatch.autoReplyEnabled ?? false
    );
    const autoReplyMessageText =
        accountRecordMatch.auto_reply_message_text ||
        accountRecordMatch.autoReplyMessageText ||
        fallbackAutoReplyMessage;

    const clientUserObj = {
        ...accountRecordMatch,
        identityName: accountRecordMatch.identity_name,
        accountType: accountRecordMatch.account_type,
        dialingCode: accountRecordMatch.dialing_code,
        identifierText: accountRecordMatch.identifier_text,
        secretKey: accountRecordMatch.secret_key,
        businessName: accountRecordMatch.business_name,
        businessInfo: accountRecordMatch.business_info,
        autoReplyEnabled,
        autoReplyMessageText
    };

    const rememberMeChecked = document.getElementById("chk-signin-rememberme").checked;

    if (rememberMeChecked) {
        setSecureAuthCookie("fort_mart_logged_uid", clientUserObj.uid, 7);
        localStorage.setItem("fort_mart_cookie_fallback_uid", clientUserObj.uid);
    } else {
        setSecureAuthCookie("fort_mart_logged_uid", clientUserObj.uid, null);
        localStorage.removeItem("fort_mart_cookie_fallback_uid");
    }

    finalizeSuccessfulAuthenticationSequence(clientUserObj);
}

/**
 * Shared helper utility containing the common success operations UI updates
 */
function finalizeSuccessfulAuthenticationSequence(accountRecordMatch) {
    if (typeof APP_STATE === "undefined") {
        window.APP_STATE = {};
    }

    const fallbackAutoReplyMessage =
        typeof DEFAULT_AUTO_REPLY_MESSAGE === "string" && DEFAULT_AUTO_REPLY_MESSAGE.trim().length > 0
            ? DEFAULT_AUTO_REPLY_MESSAGE.trim()
            : "Thank you for contacting us. We will evaluate your query and message you shortly.";

    const normalizedUser = {
        ...accountRecordMatch,
        autoReplyEnabled: Boolean(
            accountRecordMatch.autoReplyEnabled ?? accountRecordMatch.auto_reply_enabled ?? false
        ),
        autoReplyMessageText:
            accountRecordMatch.autoReplyMessageText ||
            accountRecordMatch.auto_reply_message_text ||
            fallbackAutoReplyMessage
    };

    // Success State Login Sequence Activation
    APP_STATE.currentUser = normalizedUser;
    APP_STATE.chatConfiguration = {
        ...(APP_STATE.chatConfiguration || {}),
        autoReplyEnabled: normalizedUser.autoReplyEnabled,
        autoReplyMessageText: normalizedUser.autoReplyMessageText
    };

    closeActiveModalDirectly("auth-modal");

    // Refresh structural visual nodes dependencies based on admin flag states
    const adminNavItem = document.getElementById("admin-nav-item");
    const adminSuiteBtn = document.getElementById("admin-add-suite-site-btn");

    if (normalizedUser.uid === "admin") {
        if (adminNavItem) adminNavItem.classList.remove("hidden-admin-node");
        if (adminSuiteBtn) adminSuiteBtn.classList.remove("hidden-node");
        renderAdminDashboardMetricsCounters();
    } else {
        if (adminNavItem) adminNavItem.classList.add("hidden-admin-node");
        if (adminSuiteBtn) adminSuiteBtn.classList.add("hidden-node");
    }

    // Render profile interface modifications context arrays
    const navUserAvatar = document.getElementById("nav-user-avatar");
    if (navUserAvatar) {
        navUserAvatar.src = normalizedUser.avatar ||
        "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23ffffff'><path d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z'/></svg>";
    }

    syncDrawerGuestTerminalNodeToActiveUser();
    changelogoutosignupviceVersa();

    if (typeof hydrateChatSettingsFormFromCurrentUser === "function") {
        hydrateChatSettingsFormFromCurrentUser();
    }

    // Launch Success Overlay Greeting Box
    const welcomeModal = document.getElementById("welcome-modal");
    if (welcomeModal) welcomeModal.classList.add("active");

    if (typeof renderMarketplaceProductsDisplayLoop === "function") {
        renderMarketplaceProductsDisplayLoop();
    }

    if (typeof hydrateChatsFromSupabase === "function") {
        hydrateChatsFromSupabase();
    }
    if (typeof subscribeToRealtimeChats === "function") {
        subscribeToRealtimeChats();
    }
    if (typeof renderAdminDashboardMetricsCounters === "function") {
        renderAdminDashboardMetricsCounters();
    }
    if (typeof recalculateSystemAnalyticalMetricsSummary === "function") {
        recalculateSystemAnalyticalMetricsSummary("All");
    }
}

/** Registration System Multi-step Engine Framework Array */
let SIGNUP_WIZARD_TEMPORARY_OBJECT = {};

function renderSignUpModalWizardStepOne() {
    const wrapperTargetNode = document.getElementById("auth-modal-content");
    wrapperTargetNode.innerHTML = `
        <h3>Sign Up - Provide Contact (Step 1 of 4)</h3>
        <div class="form-input-container margin-top-sm">
            <label>Select Preferred Location:</label>
            <select id="reg-country" class="form-field-control" onchange="evaluateSignUpStepOneFormCompletenessStateValidation()">
                <option value="Nigeria|+234" selected>Nigeria (+234)</option>
            </select>
        </div>
    
        <div class="form-input-container">
            <label>Input Email Address:</label>
            <input type="text" name:="email" id="reg-identifier" class="form-field-control" placeholder="Input email address:" oninput="evaluateSignUpStepOneFormCompletenessStateValidation()">
            <div id="err-reg-step1-feedback" class="text-danger-alert hidden-node">Input all information properly</div>
        </div>
        
        <div class="form-checkbox-group-row margin-top-xs">
            <input type="checkbox" id="chk-reg-terms" onchange="evaluateSignUpStepOneFormCompletenessStateValidation()">
            <label for="chk-reg-terms" style="font-size:0.82rem;">I accept the <a href="fort-mart-terms-and-conditions.html" >terms and conditions</a></label>
        </div>
        <div class="form-checkbox-group-row margin-top-xs">
            <input type="checkbox" id="chk-reg-privacy" onchange="evaluateSignUpStepOneFormCompletenessStateValidation()">
            <label for="chk-reg-privacy" style="font-size:0.82rem;">I accept the <a href="fort-mart-privacy-policy.html" >privacy policy</a></label>
        </div>

        <div class="btn-group margin-top-md">
            <button onclick="closeActiveModalDirectly('auth-modal')" class="btn-gray">Cancel</button>
            <button id="btn-signup-step1-next" onclick="executeProcessSignUpStepOneNextSequenceAction()" class="btn-blue faintly-colored" disabled>Next</button>
        </div>
    `;
}

function evaluateSignUpStepOneFormCompletenessStateValidation() {
    const identifierTextVal = document.getElementById("reg-identifier").value.trim();
    const termsAcceptedFlag = document.getElementById("chk-reg-terms").checked;
    const privacyAcceptedFlag = document.getElementById("chk-reg-privacy").checked;
    const nextButtonNode = document.getElementById("btn-signup-step1-next");
    
    if(identifierTextVal.length > 4 && termsAcceptedFlag && privacyAcceptedFlag) {
        nextButtonNode.disabled = false;
        nextButtonNode.classList.remove("faintly-colored");
    } else {
        nextButtonNode.disabled = true;
        nextButtonNode.classList.add("faintly-colored");
    }
}

async function executeProcessSignUpStepOneNextSequenceAction() {
    const countrySelect = document.getElementById("reg-country");
    const identifierInput = document.getElementById("reg-identifier");
    const errFieldFeedback = document.getElementById("err-reg-step1-feedback");
    const nextButtonNode = document.getElementById("btn-signup-step1-next");

    if (!countrySelect || !identifierInput || !errFieldFeedback) return;

    const countryRawVal = countrySelect.value.split("|");
    const dialingCode = (countryRawVal[1] || "").trim();
    const identifierInputVal = identifierInput.value.trim();

    errFieldFeedback.classList.add("hidden-node");
    errFieldFeedback.innerText = "Input all information properly";

    if (!dialingCode || !identifierInputVal) {
        errFieldFeedback.innerText = "Please enter a valid email address.";
        errFieldFeedback.classList.remove("hidden-node");
        return;
    }

    // 1. Fast in-memory check first
    const usersCache = Array.isArray(SYSTEM_DATABASE?.users) ? SYSTEM_DATABASE.users : [];
    const duplicateInMemory = usersCache.find(
        u =>
            u &&
            String(u.dialingCode || u.dialing_code || "").trim() === dialingCode &&
            String(u.identifierText || u.identifier_text || "").trim().toLowerCase() === identifierInputVal.toLowerCase()
    );

    if (duplicateInMemory) {
        errFieldFeedback.innerText = "An account is already linked to this phone number/email address. Sign in.";
        errFieldFeedback.classList.remove("hidden-node");
        return;
    }

    const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
    if (!db) {
        errFieldFeedback.innerText = "Unable to verify account right now. Please try again.";
        errFieldFeedback.classList.remove("hidden-node");
        return;
    }

    const originalBtnText = nextButtonNode ? nextButtonNode.innerText : "Next";
    if (nextButtonNode) {
        nextButtonNode.disabled = true;
        nextButtonNode.classList.add("faintly-colored");
        nextButtonNode.innerText = "Checking...";
    }

    try {
        // 2. Authoritative database check regardless of initial hydration timing
        const { data: existingUsers, error: checkError } = await db
            .from("users")
            .select("uid, dialing_code, identifier_text")
            .eq("dialing_code", dialingCode)
            .ilike("identifier_text", identifierInputVal)
            .limit(1);

        if (checkError) {
            console.error("Signup duplicate check failed:", checkError.message);
            errFieldFeedback.innerText = "Could not verify email availability. Please try again.";
            errFieldFeedback.classList.remove("hidden-node");
            return;
        }

        if (Array.isArray(existingUsers) && existingUsers.length > 0) {
            errFieldFeedback.innerText = "An account is already linked to this phone number/email address. Sign in.";
            errFieldFeedback.classList.remove("hidden-node");
            return;
        }

        SIGNUP_WIZARD_TEMPORARY_OBJECT.country = countryRawVal[0];
        SIGNUP_WIZARD_TEMPORARY_OBJECT.dialingCode = dialingCode;
        SIGNUP_WIZARD_TEMPORARY_OBJECT.identifierText = identifierInputVal;

        renderSignUpModalWizardStepTwo();
    } catch (err) {
        console.error("Unexpected error during signup duplicate check:", err);
        errFieldFeedback.innerText = "Network error while checking account availability. Please try again.";
        errFieldFeedback.classList.remove("hidden-node");
    } finally {
        const stillOnStepOne = document.getElementById("btn-signup-step1-next");
        if (stillOnStepOne) {
            stillOnStepOne.innerText = originalBtnText;
            if (typeof evaluateSignUpStepOneFormCompletenessStateValidation === "function") {
                evaluateSignUpStepOneFormCompletenessStateValidation();
            } else {
                stillOnStepOne.disabled = false;
                stillOnStepOne.classList.remove("faintly-colored");
            }
        }
    }
}

function renderSignUpModalWizardStepTwo() {
    const wrapperTargetNode = document.getElementById("auth-modal-content");
    wrapperTargetNode.innerHTML = `
        <h3>Sign Up - Provide Account Info (Step 2 of 4)</h3>
        <div class="form-input-container margin-top-sm">
            <label>Select Account Type:</label>
            <select id="reg-account-type" class="form-field-control" onchange="toggleSignUpStepTwoClassificationFormsLayout(this.value)">
                <option value="personal" selected>Personal (Consumer) Account</option>
                <option value="business">Business (Commercial) Account</option>
            </select>
        </div>
        
        <div id="signup-dynamic-fields-wrapper">
            <div class="form-input-container">
                <label>Input Personal Full Name:</label>
                <input type="text" name="name" id="reg-personal-name" class="form-field-control" placeholder="Enter personal name" oninput="validateSignUpStepTwoDataFormCompleteness()">
            </div>
            <div class="form-input-container">
                <label>Upload Profile Picture (Optional):</label>
                <div class="form-input-container-image">
                    <div class="preview-box" style="min-height: 100px; display: flex; align-items: center; justify-content: center; border: 1px dashed #ccc; margin-bottom: 10px;">
                        <span id="placeholderTextimg-signup">No image selected</span>
                        <img id="imagePreview-signup" alt="Image Preview" style="max-width: 100%; max-height: 200px; display: none;">
                    </div>
                </div>
                <input type="file" id="reg-avatar-file" class="form-field-control" accept=".png, .jpg, .jpeg" onchange="processSignUpAvatarFileSelection()">
            </div>
            <div id="err-reg-step2-feedback" class="text-danger-alert hidden-node">Input all information properly</div>
        </div>

        <div class="btn-group margin-top-md">
            <button onclick="renderSignUpModalWizardStepOne()" class="btn-gray">Back</button>
            <button id="btn-signup-step2-next" onclick="executeProcessSignUpStepTwoNextSequenceAction()" class="btn-blue faintly-colored" disabled>Next</button>
        </div>
    `;
    SIGNUP_WIZARD_TEMPORARY_OBJECT.avatar = ""; 
    SIGNUP_WIZARD_TEMPORARY_OBJECT.isAvatarReading = false;
    validateSignUpStepTwoDataFormCompleteness();
}

function toggleSignUpStepTwoClassificationFormsLayout(selectedClassificationType) {
    const fieldsWrapper = document.getElementById("signup-dynamic-fields-wrapper");
    if(selectedClassificationType === 'personal') {
        fieldsWrapper.innerHTML = `
            <div class="form-input-container">
                <label>Input Personal Full Name:</label>
                <input type="text" name="name" id="reg-personal-name" class="form-field-control" placeholder="Enter personal name" oninput="validateSignUpStepTwoDataFormCompleteness()">
            </div>
            <div class="form-input-container">
                <label>Upload Profile Picture (Optional):</label>
                <div class="form-input-container-image">
                    <div class="preview-box" style="min-height: 100px; display: flex; align-items: center; justify-content: center; border: 1px dashed #ccc; margin-bottom: 10px;">
                        <span id="placeholderTextimg-signup">No image selected</span>
                        <img id="imagePreview-signup" alt="Image Preview" style="max-width: 100%; max-height: 200px; display: none;">
                    </div>
                </div>
                <input type="file" id="reg-avatar-file" class="form-field-control" accept=".png, .jpg, .jpeg" onchange="processSignUpAvatarFileSelection()">
            </div>
            <div id="err-reg-step2-feedback" class="text-danger-alert hidden-node">Input all information properly</div>
        `;
    } else {
        fieldsWrapper.innerHTML = `
            <div class="form-input-container">
                <label>Input Business Name:</label>
                <input type="text" id="reg-biz-name" class="form-field-control" placeholder="Enter corporate trading identity" oninput="validateSignUpStepTwoDataFormCompleteness()">
            </div>
            <div class="form-input-container">
                <label>Provide Business Public Summary:</label>
                <input type="text" id="reg-biz-info" class="form-field-control" placeholder="Briefly describe your company summary" oninput="validateSignUpStepTwoDataFormCompleteness()">
            </div>
            <div class="form-input-container">
                <label>Input Personal Full Name:</label>
                <input type="text" name="name" id="reg-personal-name" class="form-field-control" placeholder="Enter operational manager name" oninput="validateSignUpStepTwoDataFormCompleteness()">
            </div>
            <div class="form-input-container">
                <label>Inventory Specification:</label>
                <input type="text" id="reg-biz-deals" class="form-field-control" placeholder="e.g. Mobile Accessories, Clothing apparel, Laptops" oninput="validateSignUpStepTwoDataFormCompleteness()">
            </div>
            <div class="form-input-container">
                <label>Upload Profile Picture (Optional):</label>
                <div class="form-input-container-image">
                    <div class="preview-box" style="min-height: 100px; display: flex; align-items: center; justify-content: center; border: 1px dashed #ccc; margin-bottom: 10px;">
                        <span id="placeholderTextimg-signup">No image selected</span>
                        <img id="imagePreview-signup" alt="Image Preview" style="max-width: 100%; max-height: 200px; display: none;">
                    </div>
                </div>
                <input type="file" id="reg-avatar-file" class="form-field-control" accept=".png, .jpg, .jpeg" onchange="processSignUpAvatarFileSelection()">
            </div>
            <div id="err-reg-step2-feedback" class="text-danger-alert hidden-node">Input all information properly</div>
        `;
    }
    SIGNUP_WIZARD_TEMPORARY_OBJECT.avatar = ""; 
    SIGNUP_WIZARD_TEMPORARY_OBJECT.isAvatarReading = false;
    validateSignUpStepTwoDataFormCompleteness();
}

function processSignUpAvatarFileSelection() {
    const fileNode = document.getElementById("reg-avatar-file");
    const placeholder = document.getElementById("placeholderTextimg-signup");
    const preview = document.getElementById("imagePreview-signup");

    if (fileNode && fileNode.files && fileNode.files[0]) {
        // Step A: Flag that we've started reading the selected file.
        SIGNUP_WIZARD_TEMPORARY_OBJECT.isAvatarReading = true;
        validateSignUpStepTwoDataFormCompleteness(); // This disables and lightens the Next button instantly

        const readerInstance = new FileReader();
        
        readerInstance.onload = function(e) {
            // Step B: Set the preview image source, make it visible, and hide placeholder text.
            if (preview) {
                preview.src = e.target.result;
                preview.style.display = "block";
            }
            if (placeholder) {
                placeholder.style.display = "none";
            }
            
            // Step C: Complete registration tracking and clear wait locks.
            SIGNUP_WIZARD_TEMPORARY_OBJECT.avatar = e.target.result;
            SIGNUP_WIZARD_TEMPORARY_OBJECT.isAvatarReading = false;
            validateSignUpStepTwoDataFormCompleteness(); // Re-evaluate and release the Next button lock
        };

        readerInstance.onerror = function() {
            // Reset read state if file loading errors out.
            SIGNUP_WIZARD_TEMPORARY_OBJECT.isAvatarReading = false;
            validateSignUpStepTwoDataFormCompleteness();
        };

        readerInstance.readAsDataURL(fileNode.files[0]);
    } else {
        // If file input was cleared, revert preview boxes to default.
        if (preview) {
            preview.src = "";
            preview.style.display = "none";
        }
        if (placeholder) {
            placeholder.style.display = "block";
        }
        SIGNUP_WIZARD_TEMPORARY_OBJECT.avatar = "";
        SIGNUP_WIZARD_TEMPORARY_OBJECT.isAvatarReading = false;
        validateSignUpStepTwoDataFormCompleteness();
    }
}

function validateSignUpStepTwoDataFormCompleteness() {
    const currentType = document.getElementById("reg-account-type").value;
    const nextBtn = document.getElementById("btn-signup-step2-next");
    const personalNameInput = document.getElementById("reg-personal-name") ? document.getElementById("reg-personal-name").value.trim() : "";
    
    // Core check: If the FileReader is currently working, keep nextBtn disabled & faintly colored
    if (SIGNUP_WIZARD_TEMPORARY_OBJECT.isAvatarReading) {
        nextBtn.disabled = true;
        nextBtn.classList.add("faintly-colored");
        return;
    }

    if(currentType === 'personal') {
        if(personalNameInput.length > 1) {
            nextBtn.disabled = false;
            nextBtn.classList.remove("faintly-colored");
        } else {
            nextBtn.disabled = true;
            nextBtn.classList.add("faintly-colored");
        }
    } else {
        const bizNameInput = document.getElementById("reg-biz-name").value.trim();
        const bizInfoInput = document.getElementById("reg-biz-info").value.trim();
        const bizDealsInput = document.getElementById("reg-biz-deals").value.trim();
        
        if(personalNameInput.length > 1 && bizNameInput.length > 1 && bizInfoInput.length > 1 && bizDealsInput.length > 1) {
            nextBtn.disabled = false;
            nextBtn.classList.remove("faintly-colored");
        } else {
            nextBtn.disabled = true;
            nextBtn.classList.add("faintly-colored");
        }
    }
}

function executeProcessSignUpStepTwoNextSequenceAction() {
    const currentType = document.getElementById("reg-account-type").value;
    SIGNUP_WIZARD_TEMPORARY_OBJECT.accountType = currentType;
    SIGNUP_WIZARD_TEMPORARY_OBJECT.identityName = document.getElementById("reg-personal-name").value.trim();
    if(currentType === 'business') {
        SIGNUP_WIZARD_TEMPORARY_OBJECT.businessName = document.getElementById("reg-biz-name").value.trim();
        SIGNUP_WIZARD_TEMPORARY_OBJECT.businessInfo = document.getElementById("reg-biz-info").value.trim();
        SIGNUP_WIZARD_TEMPORARY_OBJECT.productsDealtIn = document.getElementById("reg-biz-deals").value.trim();
    } else {
        SIGNUP_WIZARD_TEMPORARY_OBJECT.businessName = "";
        SIGNUP_WIZARD_TEMPORARY_OBJECT.businessInfo = "";
        SIGNUP_WIZARD_TEMPORARY_OBJECT.productsDealtIn = "";
    }
    
    renderSignUpModalWizardStepThree();
}

function renderSignUpModalWizardStepThree() {
    const wrapperTargetNode = document.getElementById("auth-modal-content");
    wrapperTargetNode.innerHTML = `
        <h3>Sign Up - Create Security Password (Step 3 of 4)</h3>
        <p style="font-size:0.8rem; color:var(--fort-gray-slate); margin-top:4px;">Must contain at least 6 characters comprising 1 uppercase literal, 1 lowercase literal, 1 numeric digit, and 1 non-alphanumeric special character symbol.</p>
        
        <div class="form-input-container margin-top-sm">
            <label>Input Desired Password:</label>
            <input type="password" id="reg-password-1" class="form-field-control" placeholder="Input Password Expression">
        </div>
        <div class="form-input-container">
            <label>Re-type Password to Confirm:</label>
            <input type="password" id="reg-password-2" class="form-field-control" placeholder="Confirm Password">
            <div id="err-reg-step3-validation-msg" class="text-danger-alert hidden-node"></div>
        </div>

        <div style="margin-top: 6px; display: flex; align-items: center; gap: 6px;">
            <input type="checkbox" id="chk-reg-showpass" onchange="toggleFormPasswordVisibilityChainSignUp()">
            <label for="chk-reg-showpass" style="font-size: 0.8rem; font-weight: 400; cursor: pointer; user-select: none;">Show Passwords</label>            
        </div>

        <div class="btn-group margin-top-md">
            <button onclick="renderSignUpModalWizardStepTwo()" class="btn-gray">Back</button>
            <button onclick="executeValidateAndProcessSignUpStepThree()" class="btn-blue">Next</button>
        </div>
    `;
}

function toggleFormPasswordVisibilityChainSignUp() {
    const status = document.getElementById("chk-reg-showpass").checked;
    document.getElementById("reg-password-1").type = status ? "text" : "password";
    document.getElementById("reg-password-2").type = status ? "text" : "password";
}

function executeValidateAndProcessSignUpStepThree() {
    const pass1 = document.getElementById("reg-password-1").value;
    const pass2 = document.getElementById("reg-password-2").value;
    const errorNode = document.getElementById("err-reg-step3-validation-msg");
    errorNode.classList.add("hidden-node");
    
    const requirementStatementText = "Any password created should have at least one uppercase letter, one lowercase letter, one symbol, one number and should be at least six characters.";
    if(pass1 !== pass2) {
        errorNode.innerText = "Password mismatch configuration discovered. Verification entries must align perfectly.";
        errorNode.classList.remove("hidden-node");
        return;
    }
    
    const passesLengthTest = pass1.length >= 6;
    const passesUppercaseTest = /[A-Z]/.test(pass1);
    const passesLowercaseTest = /[a-z]/.test(pass1);
    const passesDigitTest = /[0-9]/.test(pass1);
    const passesSymbolTest = /[^A-Za-z0-9]/.test(pass1);
    if(!passesLengthTest || !passesUppercaseTest || !passesLowercaseTest || !passesDigitTest || !passesSymbolTest) {
        errorNode.innerText = requirementStatementText;
        errorNode.classList.remove("hidden-node");
        return;
    }
    
    SIGNUP_WIZARD_TEMPORARY_OBJECT.secretKey = pass1;
    sendSignUpEmailJsOtpWorkflow(true);
}

/**
 * Handles generating, tracking, and executing EmailJS calls for OTP validation.
 * Enforces a daily constraint limit of 5 total sent requests per email address.
 */
async function sendSignUpEmailJsOtpWorkflow(isInitialLaunch = false) {
    const targetEmail = SIGNUP_WIZARD_TEMPORARY_OBJECT.identifierText;
    const todayKeyStr = "otp_limit_" + new Date().toISOString().split('T')[0] + "_" + targetEmail.toLowerCase();
    
    let dailyAttemptsCount = parseInt(localStorage.getItem(todayKeyStr) || "0", 10);
    if (dailyAttemptsCount >= 5) {
        if (!isInitialLaunch) {
            const feedbackElement = document.getElementById("err-reg-step4-feedback");
            if (feedbackElement) {
                feedbackElement.innerText = "Maximum daily limit reached. You can only send up to 5 OTPs per day.";
                feedbackElement.classList.remove("hidden-node");
            }
        } else {
            renderSignUpModalWizardStepFour();
            setTimeout(() => {
                const feedbackElement = document.getElementById("err-reg-step4-feedback");
                if (feedbackElement) {
                    feedbackElement.innerText = "Maximum daily limit reached. You can only send up to 5 OTPs per day.";
                    feedbackElement.classList.remove("hidden-node");
                }
            }, 50);
        }
        return;
    }

    // Trigger visual/logical 30-second resend cooldown block on successful checks
    initiateSignUpOtpResendCooldown();
    const freshGeneratedOtpCode = Math.floor(1000 + Math.random() * 9000);
    SIGNUP_WIZARD_TEMPORARY_OBJECT.activeVerificationOtp = freshGeneratedOtpCode;

    dailyAttemptsCount++;
    localStorage.setItem(todayKeyStr, dailyAttemptsCount.toString());
    if (!isInitialLaunch) {
        const feedbackElement = document.getElementById("err-reg-step4-feedback");
        if (feedbackElement) {
            feedbackElement.innerText = "Sending fresh code...";
            feedbackElement.style.color = "blue";
            feedbackElement.classList.remove("hidden-node");
        }
    }

    try {
        if (window.emailjs) {
            await window.emailjs.send(
                "service_ejag5pe", 
                "template_jz0s31e", 
                {
                    to_email: targetEmail,
                    user_name: SIGNUP_WIZARD_TEMPORARY_OBJECT.identityName,
                    otp_code: freshGeneratedOtpCode
                }
            );
            if (isInitialLaunch) {
                renderSignUpModalWizardStepFour();
            } else {
                const feedbackElement = document.getElementById("err-reg-step4-feedback");
                if (feedbackElement) {
                    feedbackElement.innerText = "A new verification code has been successfully sent.";
                    feedbackElement.style.color = "green";
                }
            }
        } else {
            console.warn("EmailJS library not loaded on global window context.");
            if (isInitialLaunch) renderSignUpModalWizardStepFour();
        }
    } catch (sendErr) {
        console.error("EmailJS transport error:", sendErr);
        if (isInitialLaunch) {
            renderSignUpModalWizardStepFour();
        } else {
            const feedbackElement = document.getElementById("err-reg-step4-feedback");
            if (feedbackElement) {
                feedbackElement.innerText = "Failed to send code. Please check your connection.";
                feedbackElement.style.color = "red";
            }
        }
    }
}

/**
 * Handles running tracking operations and layouts for the registration 30-second timer.
 */
function initiateSignUpOtpResendCooldown() {
    if (SIGNUP_WIZARD_TEMPORARY_OBJECT.signUpOtpInterval) {
        clearInterval(SIGNUP_WIZARD_TEMPORARY_OBJECT.signUpOtpInterval);
    }

    SIGNUP_WIZARD_TEMPORARY_OBJECT.signUpOtpSecondsLeft = 30;

    SIGNUP_WIZARD_TEMPORARY_OBJECT.signUpOtpInterval = setInterval(() => {
        SIGNUP_WIZARD_TEMPORARY_OBJECT.signUpOtpSecondsLeft--;
        
        const resendLinkNode = document.getElementById("signup-otp-resend-link");
        if (resendLinkNode) {
            if (SIGNUP_WIZARD_TEMPORARY_OBJECT.signUpOtpSecondsLeft > 0) {
                resendLinkNode.innerText = `Resend in ${SIGNUP_WIZARD_TEMPORARY_OBJECT.signUpOtpSecondsLeft}s`;
                resendLinkNode.style.opacity = "0.5";
                resendLinkNode.style.fontWeight = "400";
                resendLinkNode.style.pointerEvents = "none";
            } else {
                resendLinkNode.innerText = "Resend";
                resendLinkNode.style.opacity = "1";
                resendLinkNode.style.fontWeight = "600";
                resendLinkNode.style.pointerEvents = "auto";
                clearInterval(SIGNUP_WIZARD_TEMPORARY_OBJECT.signUpOtpInterval);
                SIGNUP_WIZARD_TEMPORARY_OBJECT.signUpOtpInterval = null;
            }
        } else if (SIGNUP_WIZARD_TEMPORARY_OBJECT.signUpOtpSecondsLeft <= 0) {
            clearInterval(SIGNUP_WIZARD_TEMPORARY_OBJECT.signUpOtpInterval);
            SIGNUP_WIZARD_TEMPORARY_OBJECT.signUpOtpInterval = null;
        }
    }, 1000);
}

/**
 * Click interceptor block safeguarding link responses against active cooldowns.
 */
function handleSignUpOtpResendActionClickInterception() {
    if (SIGNUP_WIZARD_TEMPORARY_OBJECT.signUpOtpSecondsLeft > 0) {
        return;
    }
    sendSignUpEmailJsOtpWorkflow(false);
}

function renderSignUpModalWizardStepFour() {
    const wrapperTargetNode = document.getElementById("auth-modal-content");
    const maskedTargetEmail = SIGNUP_WIZARD_TEMPORARY_OBJECT.identifierText;
    // Evaluate cooldown details to sustain layout state seamlessly on rendering
    const secondsLeft = SIGNUP_WIZARD_TEMPORARY_OBJECT.signUpOtpSecondsLeft || 0;
    const textLabel = secondsLeft > 0 ? `Resend in ${secondsLeft}s` : "Resend";
    const opacityStyle = secondsLeft > 0 ? "0.5" : "1";
    const weightStyle = secondsLeft > 0 ? "400" : "600";
    const pointerEventsStyle = secondsLeft > 0 ? "none" : "auto";

    wrapperTargetNode.innerHTML = `
        <h3>Sign Up - Verify Email Identity (Step 4 of 4)</h3>
        <p style="font-size:0.92rem; color:var(--fort-blue-dark); line-height: 1.5; margin-top:12px; font-weight: 500;">
            Enter the OTP sent to ${maskedTargetEmail}
        </p>
        
        <div class="form-input-container margin-top-sm" style="margin-top:15px;">
            <label>Input 4-Digit OTP Code:</label>
            <input type="text" id="reg-otp-input" class="form-field-control" placeholder="X X X X" maxlength="4" style="text-align:center; font-size:1.25rem; letter-spacing:8px;">
            <div id="err-reg-step4-feedback" class="text-danger-alert hidden-node" style="color: red; font-size: 0.8rem; margin-top: 4px;"></div>
        </div>

        <div style="margin-top: 10px; font-size: 0.85rem;">
            <span>Didn't receive message? </span>
            <a href="javascript:void(0)" 
               id="signup-otp-resend-link"
               onclick="handleSignUpOtpResendActionClickInterception()" 
               style="color: #007bff; font-weight: ${weightStyle}; opacity: ${opacityStyle}; pointer-events: ${pointerEventsStyle}; text-decoration: none;">${textLabel}</a>
        </div>

        <p style="font-size:0.92rem; color:var(--fort-blue-dark); line-height: 1.5; margin-top:12px; font-weight: 500;">
            Note: If you didn't see the message in your inbox, also check the spam section in your email and tag the email "Not Spam".
        </p>
        
        <div class="btn-group margin-top-lg" style="margin-top: 20px;">
            <button onclick="handleClearSignUpTimersAndReturnToStepThree()" class="btn-gray">Back</button>
            <button id="btn-signup-finalize-submit" onclick="executeFinalizeAccountRegistrationPipelineSubmission()" class="btn-blue">Complete Registration</button>
        </div>
    `;
}

function handleClearSignUpTimersAndReturnToStepThree() {
    // Clear intervals if navigating backward to keep UI flow crisp
    if (SIGNUP_WIZARD_TEMPORARY_OBJECT.signUpOtpInterval) {
        clearInterval(SIGNUP_WIZARD_TEMPORARY_OBJECT.signUpOtpInterval);
        SIGNUP_WIZARD_TEMPORARY_OBJECT.signUpOtpInterval = null;
    }
    SIGNUP_WIZARD_TEMPORARY_OBJECT.signUpOtpSecondsLeft = 0;
    renderSignUpModalWizardStepThree();
}

/**
 * Finalizes account registration after OTP verification, creates initial user state,
 * sends a welcome message, and updates the admin dashboard user metrics.
 */
/**
 * ------------------------------------------------------------------
 * 2. SIGN-UP & AVATAR UPLOAD WORKFLOW
 * ------------------------------------------------------------------
 */
async function executeFinalizeAccountRegistrationPipelineSubmission() {
    const db = getSupabaseClient();
    if (!db) {
        console.error("Supabase client is not ready yet.");
        return;
    }

    const userInputCodeField = document.getElementById("reg-otp-input");
    const feedbackElement = document.getElementById("err-reg-step4-feedback");
    if (feedbackElement) {
        feedbackElement.classList.add("hidden-node");
        feedbackElement.style.color = "red";
    }

    const typedOtpValue = userInputCodeField.value.trim();
    const systemExpectedValue = String(SIGNUP_WIZARD_TEMPORARY_OBJECT.activeVerificationOtp || "");
    if (!typedOtpValue || typedOtpValue !== systemExpectedValue) {
        if (feedbackElement) {
            feedbackElement.innerText = "Invalid verification token. Please verify entry values.";
            feedbackElement.classList.remove("hidden-node");
        }
        return;
    }

    // Clean up OTP tracking intervals
    if (SIGNUP_WIZARD_TEMPORARY_OBJECT.signUpOtpInterval) {
        clearInterval(SIGNUP_WIZARD_TEMPORARY_OBJECT.signUpOtpInterval);
        SIGNUP_WIZARD_TEMPORARY_OBJECT.signUpOtpInterval = null;
    }
    SIGNUP_WIZARD_TEMPORARY_OBJECT.signUpOtpSecondsLeft = 0;
    
    const generatedUid = "user_" + Date.now();
    let publicAvatarUrl = "";

    // Upload image to public Supabase Storage bucket 'user-avatars' if an image is attached
    if (SIGNUP_WIZARD_TEMPORARY_OBJECT.avatar) {
        publicAvatarUrl = await uploadAvatarToSupabaseStorage(SIGNUP_WIZARD_TEMPORARY_OBJECT.avatar, generatedUid);
    }

    const finalNewUserRecord = {
        uid: generatedUid,
        identity_name: SIGNUP_WIZARD_TEMPORARY_OBJECT.identityName,
        account_type: SIGNUP_WIZARD_TEMPORARY_OBJECT.accountType,
        country: SIGNUP_WIZARD_TEMPORARY_OBJECT.country,
        dialing_code: SIGNUP_WIZARD_TEMPORARY_OBJECT.dialingCode,
        identifier_text: SIGNUP_WIZARD_TEMPORARY_OBJECT.identifierText,
        secret_key: SIGNUP_WIZARD_TEMPORARY_OBJECT.secretKey,
        avatar: publicAvatarUrl,
        business_name: SIGNUP_WIZARD_TEMPORARY_OBJECT.businessName || SIGNUP_WIZARD_TEMPORARY_OBJECT.identityName,
        business_info: SIGNUP_WIZARD_TEMPORARY_OBJECT.businessInfo || "No descriptions detailed yet."
    };

    // Insert record asynchronously into Supabase 'users' table using the local 'db' client
    const { data: insertedUser, error: insertError } = await db
        .from('users')
        .insert([finalNewUserRecord])
        .select()
        .single();

    if (insertError) {
        console.error("Error inserting user into Supabase:", insertError.message);
        if (feedbackElement) {
            feedbackElement.innerText = "Database registration failed: " + insertError.message;
            feedbackElement.classList.remove("hidden-node");
        }
        return;
    }

    // Map DB column conventions back to client state runtime
    const activeUserObj = {
        ...insertedUser,
        identityName: insertedUser.identity_name,
        accountType: insertedUser.account_type,
        dialingCode: insertedUser.dialing_code,
        identifierText: insertedUser.identifier_text,
        secretKey: insertedUser.secret_key,
        businessName: insertedUser.business_name,
        businessInfo: insertedUser.business_info
    };

    SYSTEM_DATABASE.users.push(activeUserObj);

    // Send Admin System Welcome Notification to the new user's inbox
    if (typeof sendFortMartAdminSystemNotification === "function") {
        const isBusiness = activeUserObj.accountType === "business";
        const welcomeBody = isBusiness
            ? `Welcome to Fort Mart, ${activeUserObj.identityName}! Your Business Account (${activeUserObj.businessName}) has been created. You can now list products, manage inventory, and promote listings on the leaderboard.`
            : `Welcome to Fort Mart, ${activeUserObj.identityName}! Your account has been created successfully. Explore products, connect with sellers, or upgrade to a Business Account anytime to start selling.`;

        await sendFortMartAdminSystemNotification(
            activeUserObj.uid,
            welcomeBody,
            {
                title: "Welcome to Fort Mart",
                level: "success"
            }
        );
    }

    // Save session UID state
    setSecureAuthCookie("fort_mart_logged_uid", activeUserObj.uid, 7);
    localStorage.setItem("fort_mart_cookie_fallback_uid", activeUserObj.uid);
    APP_STATE.currentUser = activeUserObj;

    closeActiveModalDirectly('auth-modal');
    document.getElementById("welcome-modal").classList.add("active");
    renderMarketplaceProductsDisplayLoop();
    finalizeSuccessfulAuthenticationSequence(activeUserObj);
}

async function fetchForgotPasswordUserFromSupabase(dialingCode, identifier) {
    const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
    if (!db) {
        throw new Error("Supabase client is not initialized.");
    }

    const { data, error } = await db
        .from("users")
        .select("*")
        .eq("dialing_code", dialingCode)
        .ilike("identifier_text", identifier)
        .limit(1);

    if (error) {
        throw new Error("Failed to fetch user from Supabase: " + error.message);
    }

    return data && data.length > 0 ? data[0] : null;
}

async function saveUpdatedPasswordToSupabaseSecretKey(uid, newPassword) {
    const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
    if (!db) {
        throw new Error("Supabase client is not initialized.");
    }

    const { data, error } = await db
        .from("users")
        .update({ secret_key: newPassword })
        .eq("uid", uid)
        .select()
        .single();

    if (error) {
        throw new Error("Failed to save secret_key to Supabase: " + error.message);
    }

    return data;
}

function renderForgotPasswordModalWorkflow() {
    const wrapperTargetNode = document.getElementById("auth-modal-content");
    wrapperTargetNode.innerHTML = `
        <h3>Reset Password - Identify Account (Step 1 of 3)</h3>
        <p style="font-size:0.85rem; margin-top:6px; color:var(--fort-gray-slate);">
            Provide your country code and registered identification details to verify your account profile.
        </p>
        
        <div class="form-input-container margin-top-sm">
            <label style="font-size:0.82rem; font-weight:700; color:var(--fort-gray-slate);">Country Code:</label>
            <select id="forgot-country" class="form-field-control">
                <option value="+234" selected>+234 (Nigeria)</option>
            </select>
        </div>

        <div class="form-input-container margin-top-xs">
            <label style="font-size:0.82rem; font-weight:700; color:var(--fort-gray-slate);">Registration Contact (Email Address):</label>
            <input type="text" name="email" id="forgot-id" class="form-field-control" placeholder="example@domain.com">
            <div id="err-forgot-step1-feedback" class="text-danger-alert hidden-node" style="color: red; font-size: 0.8rem; margin-top: 4px;"></div>
        </div>

        <div class="btn-group margin-top-md">
            <button onclick="closeActiveModalDirectly('auth-modal')" class="btn-gray">Close</button>
            <button id="btn-forgot-step1-next" onclick="executeValidateForgotPasswordStepOnePipelineTrace()" class="btn-blue">Next</button>
        </div>
    `;
}

async function executeValidateForgotPasswordStepOnePipelineTrace() {
    const code = document.getElementById("forgot-country").value.trim();
    const rawId = document.getElementById("forgot-id").value.trim();
    const errorNode = document.getElementById("err-forgot-step1-feedback");
    const nextBtn = document.getElementById("btn-forgot-step1-next");

    errorNode.classList.add("hidden-node");
    errorNode.innerText = "";

    let accountMatch = null;
    try {
        accountMatch = await fetchForgotPasswordUserFromSupabase(code, rawId);
    } catch (err) {
        console.error(err);
        errorNode.innerText = "Unable to verify account right now. Please try again.";
        errorNode.classList.remove("hidden-node");
        return;
    }

    if (!accountMatch) {
        errorNode.innerText = "No structural match trace discovered checking records configuration baseline arrays.";
        errorNode.classList.remove("hidden-node");
        return;
    }

    SIGNUP_WIZARD_TEMPORARY_OBJECT.resetTargetUid = accountMatch.uid;
    SIGNUP_WIZARD_TEMPORARY_OBJECT.resetTargetEmail = accountMatch.identifier_text;
    SIGNUP_WIZARD_TEMPORARY_OBJECT.resetTargetName = accountMatch.identity_name || "User";

    if (nextBtn) nextBtn.disabled = true;
    await sendForgotPasswordEmailJsOtpWorkflow(true);
}

async function sendForgotPasswordEmailJsOtpWorkflow(isInitialLaunch = false) {
    const targetEmail = SIGNUP_WIZARD_TEMPORARY_OBJECT.resetTargetEmail;
    const todayKeyStr = "otp_forgot_limit_" + new Date().toISOString().split('T')[0] + "_" + targetEmail.toLowerCase();
    
    let dailyAttemptsCount = parseInt(localStorage.getItem(todayKeyStr) || "0", 10);
    if (dailyAttemptsCount >= 5) {
        if (!isInitialLaunch) {
            const feedbackElement = document.getElementById("err-forgot-step2-feedback");
            if (feedbackElement) {
                feedbackElement.innerText = "Maximum daily limit reached. You can only send up to 5 recovery OTPs per day.";
                feedbackElement.classList.remove("hidden-node");
            }
        } else {
            renderForgotPasswordOtpVerificationLayout();
            setTimeout(() => {
                const feedbackElement = document.getElementById("err-forgot-step2-feedback");
                if (feedbackElement) {
                    feedbackElement.innerText = "Maximum daily limit reached. You can only send up to 5 recovery OTPs per day.";
                    feedbackElement.classList.remove("hidden-node");
                }
            }, 50);
        }
        return;
    }

    // Trigger the 30 seconds countdown timer when a request successfully passes limits
    initiateOtpResendCooldown();

    const freshGeneratedOtpCode = Math.floor(1000 + Math.random() * 9000);
    SIGNUP_WIZARD_TEMPORARY_OBJECT.activeResetOtp = freshGeneratedOtpCode;

    dailyAttemptsCount++;
    localStorage.setItem(todayKeyStr, dailyAttemptsCount.toString());

    if (!isInitialLaunch) {
        const feedbackElement = document.getElementById("err-forgot-step2-feedback");
        if (feedbackElement) {
            feedbackElement.innerText = "Sending fresh token key paths...";
            feedbackElement.style.color = "blue";
            feedbackElement.classList.remove("hidden-node");
        }
    }

    try {
        if (window.emailjs) {
            await window.emailjs.send(
                "service_ejag5pe", 
                "template_nzub7tk", 
                {
                    to_email: targetEmail,
                    user_name: SIGNUP_WIZARD_TEMPORARY_OBJECT.resetTargetName,
                    otp_code: freshGeneratedOtpCode
                }
            );
            if (isInitialLaunch) {
                renderForgotPasswordOtpVerificationLayout();
            } else {
                const feedbackElement = document.getElementById("err-forgot-step2-feedback");
                if (feedbackElement) {
                    feedbackElement.innerText = "A new security token validation string code has been sent.";
                    feedbackElement.style.color = "green";
                }
            }
        } else {
            console.warn("EmailJS script dependency structure is unavailable.");
            if (isInitialLaunch) renderForgotPasswordOtpVerificationLayout();
        }
    } catch (sendErr) {
        console.error("EmailJS password recovery submission sequence failure:", sendErr);
        if (isInitialLaunch) {
            renderForgotPasswordOtpVerificationLayout();
        } else {
            const feedbackElement = document.getElementById("err-forgot-step2-feedback");
            if (feedbackElement) {
                feedbackElement.innerText = "Failed transmission delivery. Please verify connectivity.";
                feedbackElement.style.color = "red";
            }
        }
    }
}

/**
 * Handles controlling tracking values and interval states for the 30-second cooldown.
 */
function initiateOtpResendCooldown() {
    // Clear any existing active intervals to avoid duplicate speed runners
    if (SIGNUP_WIZARD_TEMPORARY_OBJECT.otpCooldownInterval) {
        clearInterval(SIGNUP_WIZARD_TEMPORARY_OBJECT.otpCooldownInterval);
    }

    SIGNUP_WIZARD_TEMPORARY_OBJECT.otpCooldownSecondsLeft = 30;

    SIGNUP_WIZARD_TEMPORARY_OBJECT.otpCooldownInterval = setInterval(() => {
        SIGNUP_WIZARD_TEMPORARY_OBJECT.otpCooldownSecondsLeft--;
        
        const resendLinkNode = document.getElementById("forgot-otp-resend-link");
        if (resendLinkNode) {
            if (SIGNUP_WIZARD_TEMPORARY_OBJECT.otpCooldownSecondsLeft > 0) {
                resendLinkNode.innerText = `Resend in ${SIGNUP_WIZARD_TEMPORARY_OBJECT.otpCooldownSecondsLeft}s`;
                resendLinkNode.style.opacity = "0.5";
                resendLinkNode.style.fontWeight = "400";
                resendLinkNode.style.pointerEvents = "none";
            } else {
                resendLinkNode.innerText = "Resend";
                resendLinkNode.style.opacity = "1";
                resendLinkNode.style.fontWeight = "600";
                resendLinkNode.style.pointerEvents = "auto";
                clearInterval(SIGNUP_WIZARD_TEMPORARY_OBJECT.otpCooldownInterval);
                SIGNUP_WIZARD_TEMPORARY_OBJECT.otpCooldownInterval = null;
            }
        } else if (SIGNUP_WIZARD_TEMPORARY_OBJECT.otpCooldownSecondsLeft <= 0) {
            // Stop interval if element context is out of layout focus
            clearInterval(SIGNUP_WIZARD_TEMPORARY_OBJECT.otpCooldownInterval);
            SIGNUP_WIZARD_TEMPORARY_OBJECT.otpCooldownInterval = null;
        }
    }, 1000);
}

/**
 * Wrapper interceptor ensuring code execution doesn't process if a cooldown window is active.
 */
function handleOtpResendActionClickInterception() {
    if (SIGNUP_WIZARD_TEMPORARY_OBJECT.otpCooldownSecondsLeft > 0) {
        return; 
    }
    sendForgotPasswordEmailJsOtpWorkflow(false);
}

function renderForgotPasswordOtpVerificationLayout() {
    const wrapperTargetNode = document.getElementById("auth-modal-content");
    const maskedTargetEmail = SIGNUP_WIZARD_TEMPORARY_OBJECT.resetTargetEmail;

    // Evaluate state properties dynamically on initial layout attachment
    const secondsLeft = SIGNUP_WIZARD_TEMPORARY_OBJECT.otpCooldownSecondsLeft || 0;
    const textLabel = secondsLeft > 0 ? `Resend in ${secondsLeft}s` : "Resend";
    const opacityStyle = secondsLeft > 0 ? "0.5" : "1";
    const weightStyle = secondsLeft > 0 ? "400" : "600";
    const pointerEventsStyle = secondsLeft > 0 ? "none" : "auto";

    wrapperTargetNode.innerHTML = `
        <h3>Reset Password - Verify Identity (Step 2 of 3)</h3>
        <p style="font-size:0.92rem; color:var(--fort-blue-dark); line-height: 1.5; margin-top:12px; font-weight: 500;">
            Enter the OTP sent to ${maskedTargetEmail}
        </p>
        
        <div class="form-input-container margin-top-sm" style="margin-top:15px;">
            <label style="font-size:0.82rem; font-weight:700; color:var(--fort-gray-slate);">Input 4-Digit Security Reset Code Key:</label>
            <input type="text" id="forgot-otp-input" class="form-field-control" placeholder="X X X X" maxlength="4" style="text-align:center; font-size:1.25rem; letter-spacing:8px;">
            <div id="err-forgot-step2-feedback" class="text-danger-alert hidden-node" style="color: red; font-size: 0.8rem; margin-top: 4px;"></div>
        </div>

        <div style="margin-top: 10px; font-size: 0.85rem;">
            <span>Didn't receive message? </span>
            <a href="javascript:void(0)" 
               id="forgot-otp-resend-link"
               onclick="handleOtpResendActionClickInterception()" 
               style="color: #007bff; font-weight: ${weightStyle}; opacity: ${opacityStyle}; pointer-events: ${pointerEventsStyle}; text-decoration: none;">${textLabel}</a>
        </div>

        <p style="font-size:0.92rem; color:var(--fort-blue-dark); line-height: 1.5; margin-top:12px; font-weight: 500;">
            Note: If you didn't see the message in your inbox, also check the spam section in your email and tag the email "Not Spam".
        </p>
        
        <div class="btn-group margin-top-lg" style="margin-top: 20px;">
            <button onclick="renderForgotPasswordModalWorkflow()" class="btn-gray">Back</button>
            <button id="btn-forgot-finalize-otp" onclick="executeValidateForgotPasswordOtpEntryToken()" class="btn-blue">Verify Code</button>
        </div>
    `;
}

function executeValidateForgotPasswordOtpEntryToken() {
    const userInputCodeField = document.getElementById("forgot-otp-input");
    const feedbackElement = document.getElementById("err-forgot-step2-feedback");
    if (feedbackElement) {
        feedbackElement.classList.add("hidden-node");
        feedbackElement.style.color = "red";
    }

    const typedOtpValue = userInputCodeField.value.trim();
    const systemExpectedValue = String(SIGNUP_WIZARD_TEMPORARY_OBJECT.activeResetOtp || "");
    if (!typedOtpValue || typedOtpValue !== systemExpectedValue) {
        if (feedbackElement) {
            feedbackElement.innerText = "Invalid security verification token matched. Verify entry values.";
            feedbackElement.classList.remove("hidden-node");
        }
        return;
    }

    // Clean up timers on successful validation phase transitions
    if (SIGNUP_WIZARD_TEMPORARY_OBJECT.otpCooldownInterval) {
        clearInterval(SIGNUP_WIZARD_TEMPORARY_OBJECT.otpCooldownInterval);
        SIGNUP_WIZARD_TEMPORARY_OBJECT.otpCooldownInterval = null;
    }
    SIGNUP_WIZARD_TEMPORARY_OBJECT.otpCooldownSecondsLeft = 0;

    renderForgotPasswordStepTwoLayout();
}

function renderForgotPasswordStepTwoLayout() {
    const wrapperTargetNode = document.getElementById("auth-modal-content");
    wrapperTargetNode.innerHTML = `
        <h3>Reset Password - Define New Security Key (Step 3 of 3)</h3>
        <div class="form-input-container margin-top-sm">
            <label>Input New Security Access Password Token Key Pattern:</label>
            <input type="password" id="forgot-newpass-1" class="form-field-control" placeholder="New Password Expression">
        </div>
        <div class="form-input-container">
            <label>Re-type New Password Expression to Confirm Alignment:</label>
            <input type="password" id="forgot-newpass-2" class="form-field-control" placeholder="Confirm Password Expression">
            <div id="err-forgot-newpass-feedback" class="text-danger-alert hidden-node" style="color: red; font-size: 0.8rem; margin-top: 4px;"></div>
        </div>
        <div class="btn-group" style="margin-top: 15px;">
            <button onclick="closeActiveModalDirectly('auth-modal')" class="btn-gray">Discard Session</button>
            <button onclick="executeCommitNewPasswordToSystemDatabase()" class="btn-blue">Save & Login</button>
        </div>
    `;
}

/**
 * ------------------------------------------------------------------
 * 4. FORGOT PASSWORD WORKFLOW
 * ------------------------------------------------------------------
 */
async function executeCommitNewPasswordToSystemDatabase() {
    const p1 = document.getElementById("forgot-newpass-1").value;
    const p2 = document.getElementById("forgot-newpass-2").value;
    const errorNode = document.getElementById("err-forgot-newpass-feedback");
    errorNode.classList.add("hidden-node");

    if (p1 !== p2) {
        errorNode.innerText = "Password structural mismatch discovered checking confirmation fields.";
        errorNode.classList.remove("hidden-node");
        return;
    }

    if (p1.length < 6 || !/[A-Z]/.test(p1) || !/[a-z]/.test(p1) || !/[0-9]/.test(p1) || !/[^A-Za-z0-9]/.test(p1)) {
        errorNode.innerText = "Password must have at least one uppercase letter, one lowercase letter, one symbol, one number and be at least six characters.";
        errorNode.classList.remove("hidden-node");
        return;
    }

    const targetUid = SIGNUP_WIZARD_TEMPORARY_OBJECT.resetTargetUid;
    let updatedUser;

    try {
        updatedUser = await saveUpdatedPasswordToSupabaseSecretKey(targetUid, p1);
    } catch (updateError) {
        console.error("Error updating secret_key in Supabase:", updateError.message);
        errorNode.innerText = "Failed to update password: " + updateError.message;
        errorNode.classList.remove("hidden-node");
        return;
    }

    const clientUserObj = {
        ...updatedUser,
        identityName: updatedUser.identity_name,
        accountType: updatedUser.account_type,
        dialingCode: updatedUser.dialing_code,
        identifierText: updatedUser.identifier_text,
        secretKey: updatedUser.secret_key,
        businessName: updatedUser.business_name,
        businessInfo: updatedUser.business_info
    };

    APP_STATE.currentUser = clientUserObj;

    await notifyUserOfPasswordChange(
        clientUserObj.uid || clientUserObj.id || targetUid,
        "reset via Forgot Password",
        new Date()
    );

    closeActiveModalDirectly('auth-modal');
    document.getElementById("welcome-modal").classList.add("active");
    renderMarketplaceProductsDisplayLoop();
    finalizeSuccessfulAuthenticationSequence(clientUserObj);
    syncDrawerGuestTerminalNodeToActiveUser();
}

/**
 * Product Discovery Inventory Pipeline Management Loop & Search Filter Subsystem Engine Modules
 */
function buildCategoryRibbonFilterInterfaceElements() {
    const structuralCategoryListArray = ["Trending", "Electrical Appliances", "Mobile Devices & Computers", "Home Furniture", "Fashion Clothing Apparel", "Automotive Parts & Engines","Beauty & Personal Care", "Sports, Fitness and Outdoors", "Groceries & Essentials", "Others"];
    const targetsWrapperNode = document.getElementById("category-items-container");
    if (!targetsWrapperNode) return;
    targetsWrapperNode.innerHTML = "";
    
    structuralCategoryListArray.forEach(catName => {
        const chipBtnNode = document.createElement("button");
        chipBtnNode.className = `category-chip-btn ${APP_STATE.currentSelectedCategory === catName ? 'active' : ''}`;
        chipBtnNode.innerText = catName;
        chipBtnNode.onclick = () => {
            document.querySelectorAll(".category-chip-btn").forEach(b => b.classList.remove("active"));
            chipBtnNode.classList.add("active");
            executeCategorizedInventoryFilterAction(catName);
        };
        targetsWrapperNode.appendChild(chipBtnNode);
    });
}

function toggleCategoryDrawer() {
    const targetNode = document.getElementById("category-items-container");
    APP_STATE.categoryDrawerOpen = !APP_STATE.categoryDrawerOpen;
    if(APP_STATE.categoryDrawerOpen) {
        targetNode.classList.remove("hidden");
    } else {
        targetNode.classList.add("hidden");
    }
}

function executeCategorizedInventoryFilterAction(categoryNameString) {
    APP_STATE.currentSelectedCategory = categoryNameString;
    const subheaderNode = document.getElementById("active-category-header");
    
    if(categoryNameString === 'Trending') {
        subheaderNode.classList.add("hidden-node");
    } else {
        subheaderNode.classList.remove("hidden-node");
        document.getElementById("category-title-text").innerText = categoryNameString;
    }
    renderMarketplaceProductsDisplayLoop();
}

function handleGlobalSearch(searchStringQuery) {
    APP_STATE.searchQuery = searchStringQuery.trim().toLowerCase();
    if(APP_STATE.activeViewPage === 'home') {
         renderMarketplaceProductsDisplayLoop();
    } else if(APP_STATE.activeViewPage === 'messages') {
         renderUserConversationsLogRoster();
    } else if(APP_STATE.activeViewPage === 'my-account') {
         executeFilteringSettingsContentPaneRowsNodesDisplay(APP_STATE.searchQuery);
    }
}

function handleCategorySearch(searchStringQuery) {
    APP_STATE.searchQuery = searchStringQuery.trim().toLowerCase();
    renderMarketplaceProductsDisplayLoop();
}

// Ensure foundational state variables exist safely
if (!SYSTEM_DATABASE.pinnedLeaderboard) {
    SYSTEM_DATABASE.pinnedLeaderboard = Array(20).fill(null); // Explicit 20-slot tracking architecture
}
if (SYSTEM_DATABASE.adminSlot === undefined) {
    SYSTEM_DATABASE.adminSlot = null; // High priority admin override slot
}

// ==========================================
// ADVERTISEMENT DATA SOURCES & DATA LOGIC
// ==========================================

// Ads displayed inside the Product Grid Loop
const gridAdsPool = [
    { type: 'image', header: 'Web Hosting Deals', text: 'Get high-speed cloud hosting today!', src: 'flyer-fort-landscape.png', url: 'https://fortdevelopers.com.ng' },
    { type: 'image', header: 'Graphic Design Hub', text: 'Professional flyers and logos made fast.', src: 'fort-graphics-logo.png', url: 'https://graphics.fort-site.com.ng' },
    { type: 'image', header: 'Custom Web Apps', text: 'Build scalable platforms with Fort Developers.', src: 'flyer-fort-2_ewnab_landscape.png', url: 'https://createawebsite.fortdevelopers.com.ng' },
    { type: 'image', header: 'E-commerce Solutions', text: 'Launch your store easily.', src: 'flyer-fort-landscape.png', url: 'https://createawebsite.fortdevelopers.com.ng' },
    { type: 'image', header: 'SEO Optimization', text: 'Rank top on search engines.', src: 'flyer-fort-landscape.png', url: 'https://blogs.fortdevelopers.com.ng' },
    { type: 'image', header: 'UI/UX Redesign', text: 'Modernize your brand identity.', src: 'fort-graphics-logo.png', url: 'https://graphics.fort-site.com.ng' },
    { type: 'image', header: 'Brand Identity Suite', text: 'Full branding packages available.', src: 'flyer-fort-landscape.png', url: 'https://graphics.fort-site.com.ng' },
    { type: 'image', header: 'Enterprise Software', text: 'Custom web platforms built for scale.', src: 'flyer-fort-2_ewnab_landscape.png', url: 'https://createawebsite.fortdevelopers.com.ng' }
];

/**
 * Returns a sequential sequence of ads from an array, persisting index progress across refreshes.
 */
function getSequentialAdsChunk(adList, storageKey, countNeeded) {
    if (!adList || adList.length === 0) return [];

    let lastIndex = parseInt(localStorage.getItem(storageKey), 10);
    if (isNaN(lastIndex)) {
        lastIndex = -1;
    }

    const selectedAds = [];
    let currentIndex = lastIndex;

    for (let i = 0; i < countNeeded; i++) {
        currentIndex = (currentIndex + 1) % adList.length;
        selectedAds.push(adList[currentIndex]);
    }

    // Save the last rendered ad index for the next run
    localStorage.setItem(storageKey, currentIndex);
    return selectedAds;
}

// ==========================================
// MARKETPLACE GRID & INLINE ADS LOOP RENDER
// ==========================================

function renderMarketplaceProductsDisplayLoop() {
    const loopDisplayTargetGrid = document.getElementById("products-display-grid");
    if (!loopDisplayTargetGrid) return;

    loopDisplayTargetGrid.innerHTML = "";
    let baselineCurrencyIndicatorSymbol = "₦";
    let locationFilteringCriteriaString = "Nigeria";

    if (APP_STATE && APP_STATE.currentUser) {
        locationFilteringCriteriaString = APP_STATE.currentUser.country || "Nigeria";
        baselineCurrencyIndicatorSymbol = (locationFilteringCriteriaString === 'Nigeria') ? '₦' : '$';
    }

    const productsList = Array.isArray(SYSTEM_DATABASE.products) ? SYSTEM_DATABASE.products : [];
    const usersList = Array.isArray(SYSTEM_DATABASE.users) ? SYSTEM_DATABASE.users : [];
    const leaderboard = Array.isArray(SYSTEM_DATABASE.pinnedLeaderboard) ? SYSTEM_DATABASE.pinnedLeaderboard : [];
    const adminSlotPid = SYSTEM_DATABASE.adminSlot;

    let computedInventoryOutputArray = productsList.filter(item => {
        if (!item) return false;

        const structuralOwnerAccountPointer = usersList.find(
            u => u.uid === item.ownerUid || u.id === item.ownerUid
        );

        // Determine country without dropping items when users haven't finished hydrating yet
        const itemCountry =
            (structuralOwnerAccountPointer && structuralOwnerAccountPointer.country) ||
            item.country ||
            locationFilteringCriteriaString;

        if (itemCountry !== locationFilteringCriteriaString) return false;

        const isAdminSlotItem = Boolean(adminSlotPid && item.pid === adminSlotPid);
        const itemCategory = item.category || "Others";

        if (
            !isAdminSlotItem &&
            APP_STATE.currentSelectedCategory !== 'Trending' &&
            itemCategory !== APP_STATE.currentSelectedCategory
        ) {
            return false;
        }

        if (APP_STATE.searchQuery !== '') {
            const titleText = String(item.name || item.title || "").toLowerCase();
            const infoText = String(item.info || item.description || "").toLowerCase();
            const matchTitleFlag = titleText.includes(APP_STATE.searchQuery);
            const matchInfoFlag = infoText.includes(APP_STATE.searchQuery);
            if (!matchTitleFlag && !matchInfoFlag) return false;
        }

        return true;
    });

    let adminPinnedItem = computedInventoryOutputArray.filter(item => item.pid === adminSlotPid);
    let pinnedItems = computedInventoryOutputArray.filter(item => leaderboard.includes(item.pid) && item.pid !== adminSlotPid);
    let normalItems = computedInventoryOutputArray.filter(item => !leaderboard.includes(item.pid) && item.pid !== adminSlotPid);

    pinnedItems.sort((first, second) => leaderboard.indexOf(first.pid) - leaderboard.indexOf(second.pid));
    normalItems.sort((first, second) => (Number(second.clickCount) || 0) - (Number(first.clickCount) || 0));

    let combinedFilteredOutput = [...adminPinnedItem, ...pinnedItems, ...normalItems];
    let displayArrayToProcess = [...combinedFilteredOutput];

    if (displayArrayToProcess.length < 20) {
        let backfillDeficitCount = 20 - displayArrayToProcess.length;
        const structuralExternalAffiliateSourcesNamesArray = [
            "Jumia Hub Feed",
            "Temu Global Logistic Feed",
            "Jiji Local Ad Scraping Matrix",
            "Konga Digital Marketplace Warehouse"
        ];
        for (let idx = 0; idx < backfillDeficitCount; idx++) {
            let sourcePointerString = structuralExternalAffiliateSourcesNamesArray[idx % structuralExternalAffiliateSourcesNamesArray.length];
            displayArrayToProcess.push({
                pid: `ext_mock_${idx}`,
                ownerUid: "admin",
                name: `[Affiliate External Entity - ${sourcePointerString}] Standard Retail Inventory Match Log Unit #${1042 + idx}`,
                category: APP_STATE.currentSelectedCategory,
                info: "Synchronized fallback inventory data stream pulled from global merchant network endpoints channels tracking configurations metrics models.",
                price: parseFloat(2250 * (idx + 3)),
                coverPhoto: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23cbd5e0'><path d='M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-5 14H4v-4h11v4zm0-5H4V9h11v4zm5 5h-4V9h4v9z'/></svg>",
                aiInfo: "External cross-network catalog matrix item profile baseline validation data structure trace.",
                clickCount: 12,
                isExternalAffiliateNodeFlag: true
            });
        }
    }

    // Calculate how many ads are required (1 ad per 4 products)
    const totalAdsNeeded = Math.floor(displayArrayToProcess.length / 4);
    const adsToInject = getSequentialAdsChunk(gridAdsPool, 'lastGridAdIndex', totalAdsNeeded);
    let adPointer = 0;

    displayArrayToProcess.forEach((product, index) => {
        const contextualOwnerRecord = usersList.find(
            u => u.uid === product.ownerUid || u.id === product.ownerUid
        );
        const ownerCorporateEntityLabel = contextualOwnerRecord
            ? (contextualOwnerRecord.businessName || contextualOwnerRecord.identityName || "Verified Seller")
            : (product.ownerBusinessName || product.ownerName || "External Distribution Global Network Services Partner Hub");

        const ownerCircularAvatarSrcString = (contextualOwnerRecord && contextualOwnerRecord.avatar)
            ? contextualOwnerRecord.avatar
            : "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23718096'><path d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z'/></svg>";

        const cardContainerBlockElement = document.createElement("div");
        cardContainerBlockElement.className = "product-item-card-container rounded-rect";

        const isProductAdminPinned = (product.pid === adminSlotPid);
        const isProductPinned = leaderboard.includes(product.pid);

        let pinnedBadgeHTML = '';
        if (isProductAdminPinned) {
            pinnedBadgeHTML = `<span style="background:crimson; color:white; padding:2px 8px; font-size:0.7rem; border-radius:4px; font-weight:bold; margin-left:auto;">👑</span>`;
        } else if (isProductPinned) {
            pinnedBadgeHTML = `<span style="background:var(--fort-blue-light); color:white; padding:2px 8px; font-size:0.7rem; border-radius:4px; font-weight:bold; margin-left:auto;">📌</span>`;
        }

        const safeProductName = product.name || product.title || "Untitled Product";
        const safeProductInfo = String(product.info || product.description || "").substring(0, 100);
        const numericPrice = Number(product.price);
        const formattedPrice = Number.isFinite(numericPrice) ? numericPrice.toLocaleString() : "0";
        const safeCoverPhoto = product.coverPhoto || product.image_url || "assets/placeholder-product.png";

        cardContainerBlockElement.innerHTML = `
            <div class="poster-profile-strip" onclick="event.stopPropagation(); launchDetailedUserProfileContextOverlaySummaryModal('${product.ownerUid}');">
                <img class="mini-profile-avatar circle-container" src="${ownerCircularAvatarSrcString}" alt="Avatar">
                <span class="mini-profile-business-name">${ownerCorporateEntityLabel}</span>
                ${pinnedBadgeHTML}
            </div>
            <div class="product-card-image-box" onclick="launchComprehensiveProductSpecificationsExpandedModalView('${product.pid}')">
                <img src="${safeCoverPhoto}" alt="Inventory Core Component Render">
            </div>
            <div class="product-card-details-block" onclick="launchComprehensiveProductSpecificationsExpandedModalView('${product.pid}')">
                <h4 class="product-card-title">${safeProductName}</h4>
                <p class="product-card-description">${safeProductInfo}</p>
                <div class="product-card-price-tag">${baselineCurrencyIndicatorSymbol}${formattedPrice}</div>
                <div class="btn-group" style="margin-top:auto;">
                    ${product.isExternalAffiliateNodeFlag ?
                        `<button class="btn-gray" style="width:100%; font-size:0.8rem;" onclick="event.stopPropagation(); alert('Redirecting external processing pipelines traces safely to affiliate endpoints portals.')">Visit Merchant Channel Portal</button>` :
                        `<button class="btn-blue" style="width:100%; font-size:0.8rem;" onclick="event.stopPropagation(); initialDirectMessageCommunicationPipelineSetup('${product.ownerUid}', '${product.pid}')">Message Seller</button>`
                    }
                </div>
            </div>
        `;
        loopDisplayTargetGrid.appendChild(cardContainerBlockElement);

        // Inject 1 Ad Container card every 4 products
        if ((index + 1) % 4 === 0 && adPointer < adsToInject.length) {
            const currentAd = adsToInject[adPointer];
            const adCardElement = document.createElement("div");
            adCardElement.className = "product-item-card-container rounded-rect ad-card-item";

            let adMediaHTML = (currentAd.type === 'video')
                ? `<video src="${currentAd.src}" autoplay muted loop playsinline></video>`
                : `<img src="${currentAd.src}" alt="${currentAd.header}">`;

            adCardElement.innerHTML = `
                <span class="ad-card-badge">Sponsored Ad</span>
                <h4 style="margin: 15px 0 5px 0; font-size:0.95rem; color:var(--fort-blue-dark);">${currentAd.header}</h4>
                <p style="font-size:0.8rem; color:#4a5568;">${currentAd.text}</p>
                <div class="ad-card-media-box">${adMediaHTML}</div>
                <button class="btn-blue" style="margin-top:10px; width:100%; font-size:0.8rem;" onclick="window.open('${currentAd.url}', '_blank', 'noopener,noreferrer')">Visit Site</button>
            `;
            loopDisplayTargetGrid.appendChild(adCardElement);
            adPointer++;
        }
    });
}

async function recordProductHitCount(productIdTokenKey) {
    if (!productIdTokenKey) return;

    if (typeof SYSTEM_DATABASE === "undefined") {
        window.SYSTEM_DATABASE = { products: [] };
    }
    if (!Array.isArray(SYSTEM_DATABASE.products)) {
        SYSTEM_DATABASE.products = [];
    }

    // 1. Update local in-memory state immediately so UI counters and sorting reflect the click
    const targetedProduct = SYSTEM_DATABASE.products.find(
        p => p && (p.pid === productIdTokenKey || String(p.id) === String(productIdTokenKey))
    );
    if (targetedProduct) {
        targetedProduct.clickCount = (Number(targetedProduct.clickCount) || 0) + 1;
    }

    const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
    if (!db) {
        if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
            syncPlatformDatabaseStateToWebStorage();
        }
        return;
    }

    try {
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        const filters = [`pid.eq.${productIdTokenKey}`];
        if (uuidRegex.test(String(productIdTokenKey))) {
            filters.push(`id.eq.${productIdTokenKey}`);
        }
        if (targetedProduct && targetedProduct.id && uuidRegex.test(String(targetedProduct.id))) {
            filters.push(`id.eq.${targetedProduct.id}`);
        }

        // 2. Read current count safely (use only the column name that exists in your `products` table)
        const { data: rows, error: fetchError } = await db
            .from("products")
            .select("id, pid, click_count")
            .or(filters.join(","))
            .limit(1);

        if (fetchError) {
            console.error("Failed to fetch product click count from Supabase:", fetchError.message);
            return;
        }

        const currentRow = rows && rows[0];
        if (!currentRow) return;

        const baseCount = Number(currentRow.click_count) || (targetedProduct ? Number(targetedProduct.clickCount) - 1 : 0);
        const nextCount = Math.max(0, baseCount) + 1;

        const matchColumn = currentRow.pid ? "pid" : "id";
        const matchValue = currentRow.pid ? currentRow.pid : currentRow.id;

        const { error: updateError } = await db
            .from("products")
            .update({ click_count: nextCount })
            .eq(matchColumn, matchValue);

        if (updateError) {
            console.error("Failed to update click_count in Supabase:", updateError.message);
            return;
        }

        if (targetedProduct) {
            targetedProduct.clickCount = nextCount;
        }
    } catch (err) {
        console.error("Error executing recordProductHitCount:", err.message);
    }
}

/**
 * Utility: Converts strings to URL-friendly slugs
 */
function createProductSlug(name) {
    return name
        .toLowerCase()
        .replace(/[^a-z0-9 -]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
}

/**
 * Native Share handler for product modal
 */
async function shareProductModalDetails(productId) {
    const product = SYSTEM_DATABASE.products.find(p => p.pid === productId) || {
        pid: productId,
        name: "Synchronized Affiliate System Feed"
    };

    const targetModal = document.getElementById("product-detail-modal-body");
    if (!targetModal) return;

// 1. Create a clone to generate the exact specs image in Desktop view
    const clone = targetModal.cloneNode(true);
    clone.style.position = "absolute";
    clone.style.top = "-9999px";
    clone.style.left = "-9999px";
    
    // Force fixed desktop dimensions
    const DESKTOP_WIDTH = 1000;
    clone.style.width = `${DESKTOP_WIDTH}px`;
    clone.style.backgroundColor = "#ffffff";
    clone.style.padding = "20px";
    clone.style.borderRadius = "8px";
    
    // Modify elements per specification
    const headerTitle = clone.querySelector(".modal-title");
    if (headerTitle) {
        headerTitle.textContent = "Product Details - Fort Mart";
    }

    const closeBtn = clone.querySelector(".modal-close-icon-btn");
    if (closeBtn) closeBtn.remove();

    const actionsFooter = clone.querySelector(".modal-expanded-actions-footer-row");
    if (actionsFooter) actionsFooter.remove();

    const adminControls = clone.querySelector(".admin-controls-hub-box");
    if (adminControls) adminControls.remove();

    // Append 'Visit mart.fort-site.com.ng' to indicated left-column area
    const leftColumn = clone.querySelector(".expanded-left-visuals-column");
    if (leftColumn) {
        const visitTag = document.createElement("div");
        visitTag.style.marginTop = "15px";
        visitTag.style.fontWeight = "bold";
        visitTag.style.color = "#1a365d";
        visitTag.style.fontSize = "14px";
        visitTag.textContent = "Visit mart.fort-site.com.ng";
        leftColumn.appendChild(visitTag);
    }

    document.body.appendChild(clone);

    try {
        // Ensure html2canvas is loaded
        if (typeof html2canvas === "undefined") {
            await new Promise((resolve, reject) => {
                const script = document.createElement("script");
                script.src = "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
                script.onload = resolve;
                script.onerror = reject;
                document.head.appendChild(script);
            });
        }

        // Render canvas using desktop width and window viewport emulation
        const canvas = await html2canvas(clone, { 
            useCORS: true, 
            logging: false,
            width: DESKTOP_WIDTH,
            windowWidth: 1200
        });
        document.body.removeChild(clone);

        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        const imageFileName = `${createProductSlug(product.name)}.png`;
        const imageFile = new File([blob], imageFileName, { type: 'image/png' });

        const productSlug = createProductSlug(product.name);
        const shareUrl = `${window.location.origin}${window.location.pathname}?product=${productSlug}&pid=${product.pid}`;
        const shareText = `${shareUrl}\n${product.name} | Fort Mart\nThis product was shared from Fort Mart - mart.fort-site.com.ng`;

        // Check if browser/OS supports file sharing (Mobile & modern Web Share supported OS)
        if (navigator.canShare && navigator.canShare({ files: [imageFile] })) {
            await navigator.share({
                title: `${product.name} | Fort Mart`,
                text: shareText,
                files: [imageFile]
            });
        } else if (navigator.share) {
            // Standard link sharing if file payload is rejected by desktop OS
            await navigator.share({
                title: `${product.name} | Fort Mart`,
                text: shareText,
                url: shareUrl
            });
        } else {
            // Desktop Windows/Browser Fallback: Copy share text and download the generated spec image
            await navigator.clipboard.writeText(shareText);

            const downloadLink = document.createElement("a");
            downloadLink.href = URL.createObjectURL(blob);
            downloadLink.download = imageFileName;
            document.body.appendChild(downloadLink);
            downloadLink.click();
            document.body.removeChild(downloadLink);
            URL.revokeObjectURL(downloadLink.href);

            alert("Share message copied to clipboard and product specifications image downloaded!");
        }
    } catch (error) {
        if (document.body.contains(clone)) {
            document.body.removeChild(clone);
        }
        console.error("Error sharing product:", error);
    }
}

function launchComprehensiveProductSpecificationsExpandedModalView(productIdTokenKey, pushHistory = true) {
    if (!APP_STATE.currentUser) {
        triggerAuthenticationModalSequence();
        return;
    }

    recordProductHitCount(productIdTokenKey);

    let targetedProductItemMatch = SYSTEM_DATABASE.products.find(p => p.pid === productIdTokenKey);
    if (!targetedProductItemMatch) {
        targetedProductItemMatch = {
            pid: productIdTokenKey, 
            ownerUid: "admin", 
            name: "Synchronized Affiliate System Feed Record", 
            category: "General Ledger", 
            info: "Fallback inventory trace mapping record placeholder data structural component metrics analysis logs references.", 
            price: 12500, 
            coverPhoto: "", 
            aiInfo: "External baseline mapping tracking references model arrays values.", 
            clickCount: 1
        };
    }

    // 1. Dynamic Page Title Update
    document.title = `${targetedProductItemMatch.name} | Fort Mart`;

    // 2. Dynamic URL Update
    if (pushHistory) {
        const productSlug = createProductSlug(targetedProductItemMatch.name);
        const newUrl = `${window.location.origin}${window.location.pathname}?product=${productSlug}&pid=${targetedProductItemMatch.pid}`;
        window.history.pushState({ pid: targetedProductItemMatch.pid }, "", newUrl);
    }

    // 3. Render Product Info
    const operationalTargetProfileOwnerRecord = SYSTEM_DATABASE.users.find(u => u.uid === targetedProductItemMatch.ownerUid);
    const detailOverlayBodyNode = document.getElementById("product-detail-modal-body");
    const baselineCurrencySymbolSign = (APP_STATE.currentUser && APP_STATE.currentUser.country === 'Nigeria') ? '₦' : '$';

    let operationalActionControlsLayoutStringHTML = "";
    if (APP_STATE.currentUser && APP_STATE.currentUser.uid === targetedProductItemMatch.ownerUid) {
        operationalActionControlsLayoutStringHTML = `
            <button class="btn-gray full-width" onclick="switchSettingsSection('my-products'); navigateToPage('my-account'); closeProductSpecificationOverlay();">⚙️ Manage Products</button>
        `;
    } else {
        operationalActionControlsLayoutStringHTML = `
            <button class="btn-blue full-width" onclick="initialDirectMessageCommunicationPipelineSetup('${targetedProductItemMatch.ownerUid}', '${targetedProductItemMatch.pid}'); closeProductSpecificationOverlay();">💬 Message Seller</button>
        `;
    }

    // Admin Controls Block
    let adminPinControlHTML = "";
    const isUserAdmin = (APP_STATE.currentUser.uid === 'admin' || APP_STATE.currentUser.id === 'admin');
    if (isUserAdmin) {
        const leaderboard = SYSTEM_DATABASE.pinnedLeaderboard || [];
        const isCurrentPinned = leaderboard.includes(targetedProductItemMatch.pid);
        const isAdminSlotOccupant = (SYSTEM_DATABASE.adminSlot === targetedProductItemMatch.pid);

        adminPinControlHTML = `
            <div class="admin-controls-hub-box">
                <span class="admin-controls-title">🛡️ Admin Controls Hub</span>
                <div class="admin-controls-btn-row">
                    <button class="${isCurrentPinned ? 'btn-gray' : 'btn-blue'} admin-btn" onclick="executeToggleProductPinState('${targetedProductItemMatch.pid}')">
                        ${isCurrentPinned ? '🛑 Unpin Standard Slot' : '📌 Pin to Standard'}
                    </button>
                    <button class="${isAdminSlotOccupant ? 'btn-danger' : 'btn-success'} admin-btn admin-btn-slot" style="background: ${isAdminSlotOccupant ? 'crimson':'green'};" onclick="toggleAdminExclusiveSlotState('${targetedProductItemMatch.pid}')">
                        ${isAdminSlotOccupant ? '❌ Unassign Admin Slot' : '👑 Assign Admin Slot'}
                    </button>
                </div>
            </div>
        `;
    }

    const coverPhotoSrc = targetedProductItemMatch.coverPhoto || 'assets/placeholder-product.png';

    // 4. Exact HTML layout matching Expected.PNG
    detailOverlayBodyNode.innerHTML = `
        <div class="modal-expanded-header-row">
            <h3 class="modal-title">Product Details</h3>
            <button class="modal-close-icon-btn" onclick="closeProductSpecificationOverlay()">✕</button>
        </div>
        <div class="modal-expanded-content-split-grid margin-top-md">
            <div class="expanded-left-visuals-column">
                <div class="expanded-master-image-box rounded-rect">
                    <img src="${coverPhotoSrc}" alt="${targetedProductItemMatch.name}">
                </div>
            </div>
            <div class="expanded-right-details-column">
                <div class="vendor-profile-summary-row">
                    <img src="${(operationalTargetProfileOwnerRecord && operationalTargetProfileOwnerRecord.avatar) ? operationalTargetProfileOwnerRecord.avatar : 'data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'%23a0aec0\'><path d=\'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z\'/></svg>'}" class="circle-container vendor-avatar-img" alt="Vendor Profile">
                    <div>
                        <h4 class="vendor-business-name">${operationalTargetProfileOwnerRecord ? operationalTargetProfileOwnerRecord.businessName : 'Sarah Logistics & Supply'}</h4>
                        <span class="vendor-country-tag">Country: ${operationalTargetProfileOwnerRecord ? operationalTargetProfileOwnerRecord.country : 'Nigeria'}</span>
                    </div>
                </div>

                <h2 class="product-title-text">${targetedProductItemMatch.name}</h2>
                <div class="product-price-tag">${baselineCurrencySymbolSign}${targetedProductItemMatch.price.toLocaleString()}</div>

                <div class="spec-note-paragraph-block">
                    <h5 class="spec-section-label">PRIMARY DESCRIPTIVE SUMMARY LOGS</h5>
                    <p class="spec-section-body">${targetedProductItemMatch.info}</p>
                </div>

                <div class="spec-note-paragraph-block">
                    <h5 class="spec-section-label">MORE INFO AND SPECIFICATIONS</h5>
                    <p class="spec-section-body spec-ai-info">${targetedProductItemMatch.aiInfo || 'No details specified.'}</p>
                </div>

                ${adminPinControlHTML}

                <div class="modal-expanded-actions-footer-row" style="display: flex; gap: 10px;">
                    ${operationalActionControlsLayoutStringHTML}
                    <button class="btn-green full-width" onclick="shareProductModalDetails('${targetedProductItemMatch.pid}')">🔗 Share</button>
                </div>
            </div>
        </div>
    `;

    // 5. Display Modal
    const productModal = document.getElementById("product-detail-modal");
    if (productModal) {
        productModal.classList.add("active");
    }
}

/**
 * Helper to close the product detail overlay and clean up URL history if needed
 */
function closeProductSpecificationOverlay() {
    closeActiveModalDirectly("product-detail-modal");
    
    // Reset title back to default
    document.title = "Fort Mart - Marketplace & Chat";
    
    // Clean query params from the URL bar
    if (window.location.search) {
        const cleanUrl = `${window.location.origin}${window.location.pathname}`;
        window.history.pushState({}, "", cleanUrl);
    }
}

/**
 * URL Routing Handler
 */
async function handleProductUrlRouting() {
    const urlParams = new URLSearchParams(window.location.search);
    const pid = urlParams.get('pid');
    const uid = urlParams.get('uid');

    if (pid) {
        await launchComprehensiveProductSpecificationsExpandedModalView(pid, false);
    } else if (uid) {
        launchDetailedUserProfileContextOverlaySummaryModal(uid, false);
    } else {
        const modal = document.getElementById("product-detail-modal");
        if (modal && modal.classList.contains("active")) {
            modal.classList.remove("active");
            document.title = "Fort Mart - Marketplace & Chat";
        }
        // Clean query params from the URL bar
        if (window.location.search) {
            const cleanUrl = `${window.location.origin}${window.location.pathname}`;
            window.history.pushState({}, "", cleanUrl);
        }
    }
}

// Browser navigation listener
window.addEventListener("popstate", () => {
    handleProductUrlRouting();
});

// Run routing check on application load
window.addEventListener("DOMContentLoaded", () => {
    handleProductUrlRouting();
});


/**
 * Instantiates or ensures structural existence of leaderboard modal window frames
 */
function ensureLeaderboardModalHTMLExists() {
    if (document.getElementById("pinned-leaderboard-modal")) return;

    const modalWrapperNode = document.createElement("div");
    modalWrapperNode.id = "pinned-leaderboard-modal";
    modalWrapperNode.className = "universal-modal-container-wrapper"; // Assumes your style layout uses an '.active' class
    modalWrapperNode.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0,0,0,0.6); display: none; align-items: center;
        justify-content: center; z-index: 10000; padding: 20px;
    `;

    modalWrapperNode.innerHTML = `
        <div style="background: white; width: 100%; max-width: 550px; border-radius: 8px; padding: 20px; display: flex; flex-direction: column; max-height: 85vh;">
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">
                <h3 style="margin: 0; color: var(--fort-blue-dark);">🏆 Pinned Products Leaderboard (20 Slots)</h3>
                <button onclick="closeActiveModalDirectly('pinned-leaderboard-modal')" style="background: none; border: none; font-size: 1.3rem; cursor: pointer;">✕</button>
            </div>
            <div id="leaderboard-slots-container" style="overflow-y: auto; margin-top: 15px; flex: 1; display: flex; flex-direction: column; gap: 8px; padding-right: 4px;">
                </div>
        </div>
    `;
    document.body.appendChild(modalWrapperNode);
}

// Global active element index state pointer tracking variables
let trackingActiveSelectedLeaderboardPid = null;

/**
 * Renders list items mapping loop records indices details inside the leaderboard view
 */
function launchPinnedProductsLeaderboardModal() {
    ensureLeaderboardModalHTMLExists();
    
    const container = document.getElementById("leaderboard-slots-container");
    container.innerHTML = "";
    
    const leaderboard = SYSTEM_DATABASE.pinnedLeaderboard || [];
    
    if (leaderboard.length === 0) {
        container.innerHTML = `<p style="text-align: center; color: #718096; font-size: 0.9rem; margin: 20px 0;">No items are currently pinned to the leaderboard.</p>`;
    } else {
        leaderboard.forEach((pid, index) => {
            const product = SYSTEM_DATABASE.products.find(p => p.pid === pid);
            const isSelected = (trackingActiveSelectedLeaderboardPid === pid);
            
            const slotRowElement = document.createElement("div");
            slotRowElement.style.cssText = `
                border: 1px solid ${isSelected ? 'var(--fort-blue-primary)' : '#e2e8f0'};
                border-radius: 6px; padding: 10px; background: ${isSelected ? '#f7fafc' : 'white'};
                cursor: pointer; display: flex; flex-direction: column; gap: 8px;
            `;
            slotRowElement.onclick = () => {
                trackingActiveSelectedLeaderboardPid = isSelected ? null : pid;
                launchPinnedProductsLeaderboardModal();
            };
            
            // Handle missing fallback traces securely
            const titleText = product ? product.name : `[Unknown/Deleted Product ID: ${pid}]`;
            const clickCountInfo = product ? `(${product.clickCount || 0} views)` : '';
            
            let actionButtonsBarHTML = "";
            if (isSelected) {
                actionButtonsBarHTML = `
                    <div style="display: flex; gap: 6px; margin-top: 4px;" onclick="event.stopPropagation();">
                        <button class="btn-blue" style="flex: 1; padding: 4px; font-size: 0.75rem; font-weight: bold;" onclick="shiftLeaderboardRankPosition('${pid}', -1)">▲ Move Up</button>
                        <button class="btn-blue" style="flex: 1; padding: 4px; font-size: 0.75rem; font-weight: bold;" onclick="shiftLeaderboardRankPosition('${pid}', 1)">▼ Move Down</button>
                        <button class="btn-gray" style="flex: 1; padding: 4px; font-size: 0.75rem; font-weight: bold; background: #fed7d7; color: #c53030; border: 1px solid #feb2b2;" onclick="removeLeaderboardItemDirectly('${pid}')">🗑️ Remove</button>
                    </div>
                `;
            }
            
            slotRowElement.innerHTML = `
                <div style="display: flex; align-items: center; justify-content: space-between; font-size: 0.88rem;">
                    <div style="font-weight: bold; color: var(--fort-blue-light); display: flex; gap: 8px;">
                        <span>#${index + 1}</span>
                        <span style="color: #2d3748; font-weight: 500; max-width: 320px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${titleText}</span>
                    </div>
                    <span style="font-size: 0.75rem; color: #a0aec0;">${clickCountInfo}</span>
                </div>
                ${actionButtonsBarHTML}
            `;
            container.appendChild(slotRowElement);
        });
    }
    
    document.getElementById("pinned-leaderboard-modal").style.display = "flex";
}

async function syncAllLeaderboardSlotsToSupabase() {
  if (!Array.isArray(SYSTEM_DATABASE.pinnedLeaderboard)) return;
  const maxSlots = Math.max(20, SYSTEM_DATABASE.pinnedLeaderboard.length);
  for (let i = 0; i < maxSlots; i++) {
    await syncLeaderboardSlotToSupabase(i);
  }
}

async function syncAdminSlotToSupabase(productIdKey) {
  const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : window.supabaseClient;
  if (!db) {
    console.error("Supabase client is not ready yet.");
    return;
  }

  const { error } = await db
    .from("platform_settings")
    .upsert(
      {
        id: "main",
        admin_slot: productIdKey || null,
        updated_at: new Date().toISOString()
      },
      { onConflict: "id" }
    );

  if (error) {
    console.error("Failed to sync adminSlot to Supabase:", error.message);
  }
}

async function loadAdminSlotFromSupabase() {
    const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : window.supabaseClient;
    if (!db) {
        console.error("Supabase client is not ready yet.");
        return null;
    }

    const { data, error } = await db
        .from("platform_settings")
        .select("admin_slot")
        .eq("id", "main")
        .maybeSingle();

    if (error) {
        console.error("Failed to load adminSlot from Supabase:", error.message);
        return null;
    }

    SYSTEM_DATABASE.adminSlot = data?.admin_slot || null;
    return SYSTEM_DATABASE.adminSlot;
}

async function toggleAdminExclusiveSlotState(pid) {
  SYSTEM_DATABASE.adminSlot = SYSTEM_DATABASE.adminSlot === pid ? null : pid;
  administrativeSaveAndRefreshDisplay(pid);
  await syncAdminSlotToSupabase(SYSTEM_DATABASE.adminSlot);
}

async function shiftLeaderboardRankPosition(index, direction) {
  const list = SYSTEM_DATABASE.pinnedLeaderboard;
  if (!Array.isArray(list)) return;

  const targetIndex = index + direction;
  if (index < 0 || index >= list.length || targetIndex < 0 || targetIndex >= list.length) {
    return;
  }

  const [movedItem] = list.splice(index, 1);
  list.splice(targetIndex, 0, movedItem);

  administrativeSaveAndRefreshDisplay(movedItem);
  await syncLeaderboardSlotToSupabase(index);
  await syncLeaderboardSlotToSupabase(targetIndex);
}

async function removeLeaderboardItemDirectly(index) {
  const list = SYSTEM_DATABASE.pinnedLeaderboard;
  if (!Array.isArray(list) || index < 0 || index >= list.length) return;

  const [removedItem] = list.splice(index, 1);
  administrativeSaveAndRefreshDisplay(removedItem);
  await syncAllLeaderboardSlotsToSupabase();
}

/**
 * Overrides modal dismissal tracking utility hooks seamlessly
 */
const baselineCloseActiveModalDirectly = window.closeActiveModalDirectly;
window.closeActiveModalDirectly = function(modalIdString) {
    if (modalIdString === 'pinned-leaderboard-modal') {
        const modal = document.getElementById("pinned-leaderboard-modal");
        if (modal) modal.style.display = "none";
        return;
    }
    
    if (typeof baselineCloseActiveModalDirectly === "function") {
        baselineCloseActiveModalDirectly(modalIdString);
    } else {
        const structuralModalNode = document.getElementById(modalIdString);
        if (structuralModalNode) structuralModalNode.classList.remove("active");
    }
};

/**
 * Messenger Communications Infrastructure Core System Engine Processing Architecture Module
 */
function escapeRosterHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function getThreadUnreadCount(thread, currentUid) {
    if (!thread || !Array.isArray(thread.messageLog) || !currentUid) return 0;
    const uidStr = String(currentUid);

    return thread.messageLog.filter(msg => {
        if (!msg) return false;
        if (msg.isDeletedForAll || msg.status === "failed") return false;
        if (Array.isArray(msg.deletedBy) && msg.deletedBy.map(String).includes(uidStr)) return false;
        if (String(msg.senderUid) === uidStr) return false;

        const seenList = Array.isArray(msg.seenBy) ? msg.seenBy.map(String) : [];
        return !seenList.includes(uidStr);
    }).length;
}

function renderUserConversationsLogRoster() {
    const logContainerTargetNode = document.getElementById("chat-threads-target-list");
    if (!logContainerTargetNode) return;

    logContainerTargetNode.innerHTML = "";

    if (!APP_STATE.currentUser) return;

    if (!Array.isArray(SYSTEM_DATABASE.chats) || SYSTEM_DATABASE.chats.length === 0) {
        if (!renderUserConversationsLogRoster._hydratedOnce && typeof hydrateChatsFromSupabase === "function") {
            renderUserConversationsLogRoster._hydratedOnce = true;
            hydrateChatsFromSupabase();
        }
    }

    const currentUid = String(APP_STATE.currentUser.uid || APP_STATE.currentUser.id);
    const isAdmin = currentUid === "admin";
    const chatsList = Array.isArray(SYSTEM_DATABASE.chats) ? SYSTEM_DATABASE.chats : [];
    const usersList = Array.isArray(SYSTEM_DATABASE.users) ? SYSTEM_DATABASE.users : [];

    const defaultAvatarSrc = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23718096'><path d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z'/></svg>";

    // --- SPECIAL ADMIN BROADCAST CHANNEL CONTROLS ---
    if (isAdmin) {
        const personalBroadcastNode = document.createElement("div");
        personalBroadcastNode.className = `chat-thread-roster-row broadcast-system-node ${APP_STATE.activeChatTargetUserHash === "broadcast_personal" ? "active" : ""}`;
        personalBroadcastNode.onclick = () => activateMessengerConversationWorkspaceSessionBlock("broadcast_personal");
        personalBroadcastNode.innerHTML = `
            <div class="circle-container" style="width:38px; height:38px; background-color:#3182ce; display:flex; align-items:center; justify-content:center; color:#fff; font-weight:bold; font-size:1.1rem;">📢</div>
            <div style="flex:1; overflow:hidden;">
                <h5 style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:#2b6cb0; font-weight:800;">[ALL PERSONAL ACCOUNTS]</h5>
                <p style="font-size:0.78rem; color:var(--fort-gray-slate); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;">System Broadcast Console Terminal</p>
            </div>
        `;
        logContainerTargetNode.appendChild(personalBroadcastNode);

        const businessBroadcastNode = document.createElement("div");
        businessBroadcastNode.className = `chat-thread-roster-row broadcast-system-node ${APP_STATE.activeChatTargetUserHash === "broadcast_business" ? "active" : ""}`;
        businessBroadcastNode.onclick = () => activateMessengerConversationWorkspaceSessionBlock("broadcast_business");
        businessBroadcastNode.innerHTML = `
            <div class="circle-container" style="width:38px; height:38px; background-color:#319795; display:flex; align-items:center; justify-content:center; color:#fff; font-weight:bold; font-size:1.1rem;">📢</div>
            <div style="flex:1; overflow:hidden;">
                <h5 style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:#234e52; font-weight:800;">[ALL BUSINESS ACCOUNTS]</h5>
                <p style="font-size:0.78rem; color:var(--fort-gray-slate); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;">System Broadcast Console Terminal</p>
            </div>
        `;
        logContainerTargetNode.appendChild(businessBroadcastNode);
    } else {
        // --- PINNED FORT MART SUPPORT CARD FOR USERS ---
        const adminAccountRecord = usersList.find(
            u => u && (String(u.uid) === "admin" || String(u.id) === "admin")
        );
        const adminAvatarSrc = (adminAccountRecord && adminAccountRecord.avatar) || defaultAvatarSrc;

        const adminThread = chatsList.find(c =>
            Array.isArray(c.dynamicParticipants) &&
            c.dynamicParticipants.map(String).includes(currentUid) &&
            c.dynamicParticipants.map(String).includes("admin")
        );

        const adminUnreadCount = APP_STATE.activeChatTargetUserHash === "admin"
            ? 0
            : getThreadUnreadCount(adminThread, currentUid);

        let supportPreviewText = "Tap here to contact Fort Mart Support";
        if (adminThread && Array.isArray(adminThread.messageLog)) {
            const validAdminMsgs = adminThread.messageLog.filter(
                msg => !Array.isArray(msg.deletedBy) || !msg.deletedBy.map(String).includes(currentUid)
            );
            const lastAdminMsg = validAdminMsgs[validAdminMsgs.length - 1];
            if (lastAdminMsg) {
                if (lastAdminMsg.isDeletedForAll) {
                    supportPreviewText = "This message was deleted";
                } else if (lastAdminMsg.isFile) {
                    supportPreviewText = `📁 [Attachment] ${lastAdminMsg.text || ""}`;
                } else {
                    supportPreviewText = String(lastAdminMsg.text || "").substring(0, 38);
                }
            }
        }

        const adminBadgeHTML = adminUnreadCount > 0
            ? `<span class="chat-thread-unread-badge">${adminUnreadCount > 99 ? "99+" : adminUnreadCount}</span>`
            : "";

        const pinnedSupportNode = document.createElement("div");
        pinnedSupportNode.className = `chat-thread-roster-row pinned-support-node ${APP_STATE.activeChatTargetUserHash === "admin" ? "active" : ""} ${adminUnreadCount > 0 ? "has-unread" : ""}`;
        pinnedSupportNode.style.cssText = "border-left: 4px solid #10B981; background: linear-gradient(90deg, rgba(30,58,138,0.06) 0%, rgba(16,185,129,0.06) 100%);";
        pinnedSupportNode.onclick = () => initialDirectMessageCommunicationPipelineSetup("admin");
pinnedSupportNode.innerHTML = `
            <img src="${escapeRosterHtml(adminAvatarSrc)}" class="mini-profile-avatar circle-container" style="width:38px; height:38px;" alt="Fort Mart Support Avatar">
            <div style="flex:1; overflow:hidden; ${adminUnreadCount > 0 ? "padding-right:32px;" : ""}">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
                    <h5 style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:var(--fort-blue-dark); font-weight:800;">Fort Mart Support</h5>
                    <span style="font-size:0.65rem; background:#1E3A8A; color:#fff; padding:1px 6px; border-radius:4px; font-weight:700;">PINNED</span>
                </div>
                <p style="font-size:0.78rem; color:${adminUnreadCount > 0 ? "var(--fort-blue-dark)" : "var(--fort-gray-slate)"}; font-weight:${adminUnreadCount > 0 ? "600" : "400"}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;">${escapeRosterHtml(supportPreviewText)}</p>
            </div>
            ${adminBadgeHTML}
        `;
        logContainerTargetNode.appendChild(pinnedSupportNode);
    }

    const computedMatchingDialoguesArray = chatsList.filter(c =>
        Array.isArray(c.dynamicParticipants) &&
        c.dynamicParticipants.map(String).includes(currentUid) &&
        (isAdmin || !c.dynamicParticipants.map(String).includes("admin"))
    );

    const getThreadSortScore = (threadInstance) => {
        const msgs = Array.isArray(threadInstance.messageLog) ? threadInstance.messageLog : [];
        if (msgs.length === 0) return 0;
        const lastMsg = msgs[msgs.length - 1];
        if (lastMsg.createdAt) {
            const parsedDate = Date.parse(lastMsg.createdAt);
            if (!Number.isNaN(parsedDate)) return parsedDate;
        }
        const numericExtractionMatch = String(lastMsg.mid || "").match(/\d+/);
        return numericExtractionMatch ? parseInt(numericExtractionMatch[0], 10) : 0;
    };

    computedMatchingDialoguesArray.sort((a, b) => getThreadSortScore(b) - getThreadSortScore(a));

    if (computedMatchingDialoguesArray.length === 0 && !isAdmin) {
        const emptyHintNode = document.createElement("div");
        emptyHintNode.className = "text-center";
        emptyHintNode.style.cssText = "padding:16px; color:var(--fort-gray-slate); font-size:0.82rem;";
        emptyHintNode.innerHTML = `<p>No seller or buyer conversations yet.</p>`;
        logContainerTargetNode.appendChild(emptyHintNode);
        return;
    }

    let missingUserFetched = false;

    computedMatchingDialoguesArray.forEach(thread => {
        const opposingParticipantUid = thread.dynamicParticipants.map(String).find(id => id !== currentUid);
        if (!opposingParticipantUid) return;

        const opposingAccountRecord = usersList.find(
            u => u && (String(u.uid) === opposingParticipantUid || String(u.id) === opposingParticipantUid)
        );

        if (!opposingAccountRecord && !missingUserFetched && typeof loadPlatformDatabaseStateFromWebStorage === "function") {
            missingUserFetched = true;
            loadPlatformDatabaseStateFromWebStorage().then(() => {
                if (APP_STATE.activeViewPage === "messages") {
                    renderUserConversationsLogRoster();
                }
            });
        }

        const resolvedUid = opposingAccountRecord
            ? (opposingAccountRecord.uid || opposingAccountRecord.id)
            : opposingParticipantUid;
        const accountType = opposingAccountRecord
            ? (opposingAccountRecord.accountType || opposingAccountRecord.account_type || "personal")
            : "personal";
        const identityName = opposingAccountRecord
            ? (opposingAccountRecord.identityName || opposingAccountRecord.identity_name || "User")
            : `User (${opposingParticipantUid})`;
        const businessName = opposingAccountRecord
            ? (opposingAccountRecord.businessName || opposingAccountRecord.business_name || identityName)
            : identityName;

        const structuralLabelDisplayExpressionString = accountType === "personal"
            ? `${identityName} (Personal)`
            : `${businessName} (Business) – ${identityName}`;

        const normalizedQuery = String(APP_STATE.searchQuery || "").trim().toLowerCase();
        if (normalizedQuery !== "") {
            if (!structuralLabelDisplayExpressionString.toLowerCase().includes(normalizedQuery)) return;
        }

        const unreadCount = APP_STATE.activeChatTargetUserHash === resolvedUid
            ? 0
            : getThreadUnreadCount(thread, currentUid);

        const messageLog = Array.isArray(thread.messageLog) ? thread.messageLog : [];
        const validUserLog = messageLog.filter(
            msg => !Array.isArray(msg.deletedBy) || !msg.deletedBy.map(String).includes(currentUid)
        );
        const lastMessageLogEntry = validUserLog[validUserLog.length - 1];

        let previewTextLineString = "Click thread node to initiate workspace session.";
        if (lastMessageLogEntry) {
            const safeMsgText = String(lastMessageLogEntry.text || "");
            if (lastMessageLogEntry.isDeletedForAll) {
                previewTextLineString = "This message was deleted";
            } else if (lastMessageLogEntry.isFile) {
                if (lastMessageLogEntry.isImage) previewTextLineString = `📷 [Image] ${safeMsgText}`;
                else if (lastMessageLogEntry.isVideo) previewTextLineString = `🎥 [Video] ${safeMsgText}`;
                else previewTextLineString = `📁 [File] ${safeMsgText}`;
            } else {
                previewTextLineString = safeMsgText.substring(0, 35);
            }
        }

        const badgeHTML = unreadCount > 0
            ? `<span class="chat-thread-unread-badge">${unreadCount > 99 ? "99+" : unreadCount}</span>`
            : "";

        const rowWrapperNodeElement = document.createElement("div");
        rowWrapperNodeElement.className = `chat-thread-roster-row ${APP_STATE.activeChatTargetUserHash === resolvedUid ? "active" : ""} ${unreadCount > 0 ? "has-unread" : ""}`;
        rowWrapperNodeElement.onclick = () => activateMessengerConversationWorkspaceSessionBlock(resolvedUid);
        rowWrapperNodeElement.innerHTML = `
            <img src="${escapeRosterHtml((opposingAccountRecord && opposingAccountRecord.avatar) || defaultAvatarSrc)}" class="mini-profile-avatar circle-container" style="width:38px; height:38px;" alt="Avatar">
            <div style="flex:1; overflow:hidden; ${unreadCount > 0 ? "padding-right:32px;" : ""}">
                <h5 style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:var(--fort-blue-dark); font-weight:${unreadCount > 0 ? "800" : "700"};">${escapeRosterHtml(structuralLabelDisplayExpressionString)}</h5>
                <p style="font-size:0.78rem; color:${unreadCount > 0 ? "var(--fort-blue-dark)" : "var(--fort-gray-slate)"}; font-weight:${unreadCount > 0 ? "600" : "400"}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;">${escapeRosterHtml(previewTextLineString)}</p>
            </div>
            ${badgeHTML}
        `;
        logContainerTargetNode.appendChild(rowWrapperNodeElement);
    });
}

async function initialDirectMessageCommunicationPipelineSetup(targetVendorOwnerUidTokenKey, attachedProductPid = null) {
    if (!APP_STATE?.currentUser) {
        if (typeof triggerAuthenticationModalSequence === "function") {
            triggerAuthenticationModalSequence();
        }
        return;
    }

    const currentUid = String(APP_STATE.currentUser.uid || APP_STATE.currentUser.id || "");
    const targetUid = String(targetVendorOwnerUidTokenKey || "");

    if (!currentUid || !targetUid) return;

    if (currentUid === targetUid) {
        if (typeof showTopRightToast === "function") {
            showTopRightToast(
                "You are the seller, and according to Fort Mart application protocols there is no message yourself feature.",
                "info"
            );
        }
        return;
    }

    if (!Array.isArray(SYSTEM_DATABASE.chats)) {
        SYSTEM_DATABASE.chats = [];
    }

    let ongoingThreadMatchRecord = SYSTEM_DATABASE.chats.find(c =>
        Array.isArray(c.dynamicParticipants) &&
        c.dynamicParticipants.map(String).includes(currentUid) &&
        c.dynamicParticipants.map(String).includes(targetUid)
    );

    if (!ongoingThreadMatchRecord) {
        const newChatId = `chat_${currentUid}_${targetUid}_${Date.now()}`;
        const participants = [currentUid, targetUid];

        ongoingThreadMatchRecord = {
            chatId: newChatId,
            dynamicParticipants: participants,
            messageLog: []
        };
        SYSTEM_DATABASE.chats.push(ongoingThreadMatchRecord);

        const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
        if (db) {
            const { data: createdThread, error } = await db
                .from("chat_threads")
                .insert([
                    {
                        chat_id: newChatId,
                        participant_a: currentUid,
                        participant_b: targetUid,
                        participants: participants
                    }
                ])
                .select()
                .maybeSingle();

            if (error) {
                console.error("Failed to create chat_thread in Supabase:", error.message);
            } else if (createdThread) {
                ongoingThreadMatchRecord.chatId = createdThread.chat_id || createdThread.id || newChatId;
            }
        }

        if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
            syncPlatformDatabaseStateToWebStorage();
        }
    }

    APP_STATE.activeChatTargetUserHash = targetUid;

    if (typeof clearActiveChatComposerContext === "function") {
        clearActiveChatComposerContext();
    }

    if (attachedProductPid && typeof setChatProductAttachmentContext === "function") {
        const matchedProduct = (SYSTEM_DATABASE?.products || []).find(
            p => String(p.pid) === String(attachedProductPid)
        );
        if (matchedProduct) {
            setChatProductAttachmentContext(matchedProduct);
        }
    }

    navigateToPage("messages");
    activateMessengerConversationWorkspaceSessionBlock(targetUid);
}

async function markThreadMessagesAsSeen(thread, currentUidStr) {
    if (!thread || !Array.isArray(thread.messageLog) || !currentUidStr) return;

    const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
    const uidStr = String(currentUidStr);
    const nowIso = new Date().toISOString();
    const newlySeenMids = [];

    thread.messageLog.forEach(msg => {
        if (!msg || !msg.mid || msg.status === "failed" || msg.isDeletedForAll) return;
        // Only mark messages sent by the other participant as seen by currentUidStr
        if (String(msg.senderUid) === uidStr) return;

        const currentSeen = Array.isArray(msg.seenBy) ? msg.seenBy.map(String) : [];
        if (!currentSeen.includes(uidStr)) {
            msg.seenBy = [...currentSeen, uidStr];
            msg.seenAt = nowIso;
            newlySeenMids.push(String(msg.mid));
        }
    });

    if (newlySeenMids.length === 0) return;

    if (db) {
        const results = await Promise.all(
            newlySeenMids.map(mid => {
                const targetMsg = thread.messageLog.find(m => String(m.mid) === mid);
                return db
                    .from("chat_messages")
                    .update({
                        seen_by: targetMsg ? targetMsg.seenBy : [uidStr],
                        seen_at: nowIso
                    })
                    .eq("mid", mid);
            })
        );

        const failedUpdate = results.find(r => r && r.error);
        if (failedUpdate) {
            console.warn("Failed to update seen_by in Supabase:", failedUpdate.error.message);
        }
    }
}

function activateMessengerConversationWorkspaceSessionBlock(targetCounterpartyUidValue) {
    const targetUid = String(targetCounterpartyUidValue || "");
    if (!targetUid) return;

    APP_STATE.activeChatTargetUserHash = targetUid;

    document.getElementById("chat-pane-empty-notice")?.classList.add("hidden-node");
    const activeWorkspaceBlockNode = document.getElementById("chat-pane-active-view");
    activeWorkspaceBlockNode?.classList.remove("hidden-node");

    const conversationPane = document.getElementById("chat-conversation-pane");
    if (conversationPane) {
        conversationPane.classList.add("phone-active-thread");
    }

    const targetToolbarNodeElement = document.getElementById("chat-window-top-toolbar");
    if (!targetToolbarNodeElement) return;

    targetToolbarNodeElement.style.background = "transparent";
    targetToolbarNodeElement.style.backgroundColor = "transparent";

    const headerGradientStyle =
        "background: linear-gradient(135deg, #1E3A8A 0%, #0044cc 55%, #10B981 100%) !important; color: #FFFFFF !important; position: relative;";

    const defaultAvatar =
        "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23ffffff'><path d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z'/></svg>";

    if (targetUid === "broadcast_personal" || targetUid === "broadcast_business") {
        const headlineLabel =
            targetUid === "broadcast_personal"
                ? "Broadcast to All Personal Accounts"
                : "Broadcast to All Business Accounts";

        targetToolbarNodeElement.innerHTML = `
            <div style="display:flex; align-items:center; gap:10px; width:100%; justify-content:space-between; ${headerGradientStyle} padding:8px 14px;" class="rounded-rect chat-header-gradient">
                <div style="display:flex; align-items:center; gap:10px; color:#FFFFFF;">
                    <span style="font-weight:700; font-size:0.95rem; color:#FFFFFF !important;">📢 ${headlineLabel}</span>
                </div>
                <div class="chat-header-actions" style="display:flex; align-items:center; gap:8px; position:relative;">
                    <div class="chat-options-menu-wrapper" style="position:relative;">
                        <button type="button" class="chat-three-dot-btn" aria-label="Chat options" onclick="event.stopPropagation(); toggleChatHeaderOptionsDropdown(event)">⋮</button>
                        <div id="chat-header-options-dropdown" class="chat-options-dropdown hidden-node">
                            <button type="button" class="chat-dropdown-item" onclick="event.stopPropagation(); closeChatOptionsDropdown(); closeActiveChatWorkspace()">✕ Close Chat</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    } else {
        const usersList = Array.isArray(SYSTEM_DATABASE?.users) ? SYSTEM_DATABASE.users : [];
        const counterpartyUserRecord = usersList.find(
            u => String(u.uid || u.id || "") === targetUid
        );

        const rawName =
            counterpartyUserRecord?.identityName ||
            counterpartyUserRecord?.businessName ||
            "Fort Mart User";
        const safeName = typeof escapeHtml === "function" ? escapeHtml(rawName) : rawName;
        const avatarSrc = counterpartyUserRecord?.avatar || defaultAvatar;
        const safeTargetUidAttr = targetUid.replace(/'/g, "\\'");

        targetToolbarNodeElement.innerHTML = `
            <div style="display:flex; align-items:center; gap:10px; width:100%; justify-content:space-between; ${headerGradientStyle} padding:8px 14px;" class="rounded-rect chat-header-gradient">
                <div style="display:flex; align-items:center; gap:10px; cursor:pointer; color:#FFFFFF;" onclick="launchDetailedUserProfileContextOverlaySummaryModal('${safeTargetUidAttr}')">
                    <img src="${avatarSrc}" onerror="this.src='${defaultAvatar}'" style="width:32px; height:32px; object-fit:cover; border:2px solid rgba(255,255,255,0.85);" class="circle-container" alt="User Avatar Image Context">
                    <span style="font-weight:600; font-size:0.9rem; color:#FFFFFF !important;">${safeName}</span>
                </div>
                <div class="toolbar-buttons-sets" style="display:flex; align-items:center; gap:8px; position:relative;">
                    <button class="btn-danger desktop-only-clear-chat-btn" style="padding:4px 10px; font-size:0.75rem;" onclick="executeWipeEntireDialogueLogsHistoryContextChain()">Clear Chat</button>
                    <div class="chat-options-menu-wrapper" style="position:relative;">
                        <button type="button" class="chat-three-dot-btn" aria-label="Chat options" onclick="event.stopPropagation(); toggleChatHeaderOptionsDropdown(event)">⋮</button>
                        <div id="chat-header-options-dropdown" class="chat-options-dropdown hidden-node">
                            <button type="button" class="chat-dropdown-item mobile-only-clear-chat-item danger-item" onclick="event.stopPropagation(); closeChatOptionsDropdown(); executeWipeEntireDialogueLogsHistoryContextChain()">🗑️ Clear Chat</button>
                            <button type="button" class="chat-dropdown-item" onclick="event.stopPropagation(); closeChatOptionsDropdown(); closeActiveChatWorkspace()">✕ Close Chat</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        const currentUid = APP_STATE?.currentUser?.uid || APP_STATE?.currentUser?.id;
        const threads = Array.isArray(SYSTEM_DATABASE?.chats) ? SYSTEM_DATABASE.chats : [];
        const activeThread = threads.find(t => {
            const participants = Array.isArray(t?.dynamicParticipants)
                ? t.dynamicParticipants.map(String)
                : [];
            return (
                currentUid &&
                participants.includes(String(currentUid)) &&
                participants.includes(targetUid)
            );
        });

        if (activeThread && currentUid) {
            markThreadMessagesAsSeen(activeThread, String(currentUid));
            if (typeof renderUserConversationsLogRoster === "function") {
                renderUserConversationsLogRoster();
            }
        }
    }

    if (typeof refreshMessengerActiveStreamBubblesDisplayList === "function") {
        refreshMessengerActiveStreamBubblesDisplayList();
    }
}

function toggleChatHeaderOptionsDropdown(event) {
    if (event) event.stopPropagation();
    const dropdown = document.getElementById("chat-header-options-dropdown");
    if (dropdown) {
        dropdown.classList.toggle("hidden-node");
    }
}

function closeChatOptionsDropdown() {
    const dropdown = document.getElementById("chat-header-options-dropdown");
    if (dropdown) {
        dropdown.classList.add("hidden-node");
    }
}

function closeActiveChatWorkspace() {
    closeChatOptionsDropdown();
    const conversationPane = document.getElementById("chat-conversation-pane");
    if (conversationPane) {
        conversationPane.classList.remove("phone-active-thread");
    }

    const activeWorkspaceBlockNode = document.getElementById("chat-pane-active-view");
    if (activeWorkspaceBlockNode) {
        activeWorkspaceBlockNode.classList.add("hidden-node");
    }

    const emptyNotice = document.getElementById("chat-pane-empty-notice");
    if (emptyNotice) {
        emptyNotice.classList.remove("hidden-node");
    }

    APP_STATE.activeChatTargetUserHash = null;
    renderUserConversationsLogRoster();
}

function closePhoneConversationOverlayViewBlock() {
    closeActiveChatWorkspace();
}

// Close dropdown automatically when clicking outside
document.addEventListener("click", (e) => {
    const dropdown = document.getElementById("chat-header-options-dropdown");
    if (dropdown && !dropdown.classList.contains("hidden-node")) {
        if (!e.target.closest(".chat-options-menu-wrapper")) {
            dropdown.classList.add("hidden-node");
        }
    }
});   

function formatChatMessageTime(msg) {
    if (msg && msg.createdAt) {
        const parsed = new Date(msg.createdAt);
        if (!Number.isNaN(parsed.getTime())) {
            return parsed.toLocaleTimeString([], {
                day: "2-digit",
                month: "2-digit",
                year: "2-digit",
                hour: "2-digit",
                minute: "2-digit"
            });
        }
    }
    const timePart = msg && msg.timestamp ? String(msg.timestamp) : "";
    const datePart = msg && msg.Date ? ` ${String(msg.Date)}` : "";
    return `${timePart}${datePart}`.trim();
}

function isSafeMediaSrc(src) {
    if (!src || typeof src !== "string") return false;
    const trimmed = src.trim();
    return (
        trimmed.startsWith("https://") ||
        trimmed.startsWith("http://") ||
        trimmed.startsWith("data:image/") ||
        trimmed.startsWith("data:video/") ||
        trimmed.startsWith("blob:")
    );
}

function refreshMessengerActiveStreamBubblesDisplayList() {
    const streamTargetBoxNode = document.getElementById("chat-bubble-stream-area");
    if (!streamTargetBoxNode) return;

    const escapeText = typeof escapeRosterHtml === "function"
        ? escapeRosterHtml
        : (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

    const distanceFromBottom = streamTargetBoxNode.scrollHeight - streamTargetBoxNode.scrollTop - streamTargetBoxNode.clientHeight;
    const wasNearBottom = distanceFromBottom <= 80;

    streamTargetBoxNode.innerHTML = "";

    const currentUid = APP_STATE?.currentUser?.uid || APP_STATE?.currentUser?.id;
    const targetUid = APP_STATE?.activeChatTargetUserHash;
    if (!targetUid || !currentUid) return;

    const currentUidStr = String(currentUid);
    const targetUidStr = String(targetUid);

    if (targetUidStr === "broadcast_personal" || targetUidStr === "broadcast_business") {
        streamTargetBoxNode.innerHTML = `<div class='empty-placeholder' style='align-self:center; margin:auto;'><p style='color:#2b6cb0; font-size:0.88rem; font-weight:600;'>System Broadcast Terminal Mode Active.<br><span style='font-weight:400; color:var(--fort-gray-slate); font-size:0.8rem;'>Messages pushed through this form pipeline will automatically populate all designated account communication channels.</span></p></div>`;
        return;
    }

    const chatsList = Array.isArray(SYSTEM_DATABASE?.chats) ? SYSTEM_DATABASE.chats : [];
    const operationalThreadRecordData = chatsList.find(c =>
        Array.isArray(c.dynamicParticipants) &&
        c.dynamicParticipants.map(String).includes(currentUidStr) &&
        c.dynamicParticipants.map(String).includes(targetUidStr)
    );

    // --- FEATURE: ADMIN SUPPORT RULES BANNER AT THE TOP OF ADMIN CHAT ---
    if (targetUidStr === "admin" && currentUidStr !== "admin") {
        const quota = getUnansweredAdminSupportQuota(operationalThreadRecordData, currentUidStr);
        const bannerNode = document.createElement("div");
        bannerNode.style.cssText = "position:sticky; top:0; z-index:5; background:#fffbeb; border:1px solid #f59e0b; color:#92400e; padding:10px 12px; border-radius:8px; font-size:0.78rem; line-height:1.45; margin-bottom:10px; box-shadow:0 2px 6px rgba(0,0,0,0.06);";
        bannerNode.innerHTML = `
            <strong>⚠️ Fort Mart Support Guidelines:</strong>
            <ul style="margin:4px 0 4px 16px; padding:0;">
                <li>No repeated messages — keep your inquiry clear and direct.</li>
                <li>You can send a maximum of <strong>2 text messages</strong> and <strong>1 file attachment</strong> before receiving a reply from support.</li>
                <li><strong>Zero tolerance for abuse:</strong> Harassment or offensive language will result in account suspension.</li>
            </ul>
            <div style="font-weight:700; color:#78350f; margin-top:4px;">
                Remaining before reply: ${Math.max(0, 2 - quota.textCount)} text message(s), ${Math.max(0, 1 - quota.fileCount)} file attachment.
            </div>
        `;
        streamTargetBoxNode.appendChild(bannerNode);
    }

    const messageLog = Array.isArray(operationalThreadRecordData?.messageLog)
        ? operationalThreadRecordData.messageLog
        : [];

    if (messageLog.length === 0) {
        const emptyNotice = document.createElement("div");
        emptyNotice.className = "empty-placeholder";
        emptyNotice.style.cssText = "align-self:center; margin:auto;";
        emptyNotice.innerHTML = `<p style='color:var(--fort-gray-slate); font-size:0.85rem;'>Dialogue stream initialized. Type message lines below to execute securely transmitted communication.</p>`;
        streamTargetBoxNode.appendChild(emptyNotice);
        return;
    }

    const recipientUidStr = String(targetUidStr || "");
    const counterpartyUser = (Array.isArray(SYSTEM_DATABASE?.users) ? SYSTEM_DATABASE.users : []).find(
        u => u && String(u.uid || u.id) === recipientUidStr
    );
    const recipientAvatarSrc =
        (counterpartyUser && counterpartyUser.avatar) ||
        "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%230288d1'><path d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z'/></svg>";

    messageLog.forEach(msg => {
        if (!msg) return;
        if (Array.isArray(msg.deletedBy) && msg.deletedBy.map(String).includes(currentUidStr)) return;

        const outboundFlagCondition = String(msg.senderUid) === currentUidStr;
        const failedTransmissionFlag = msg.status === "failed";
        const safeMid = escapeText(msg.mid);
        const safeText = escapeText(msg.text || "");
        const safeMediaUrl = isSafeMediaSrc(msg.fileData) ? escapeText(msg.fileData) : (isSafeMediaSrc(msg.fileUrl) ? escapeText(msg.fileUrl) : "");

        const bubbleWrapperElementNode = document.createElement("div");
        bubbleWrapperElementNode.className = `chat-bubble-node rounded-rect ${outboundFlagCondition ? "outgoing-msg" : "incoming-msg"} ${failedTransmissionFlag ? "transmission-failed-node" : ""}`;
        bubbleWrapperElementNode.setAttribute("data-message-mid", String(msg.mid));

        let dynamicTicksLayoutHTML = "";
        let bodyLayoutHTML = "";
        let downloadControlHTML = "";

        if (outboundFlagCondition && !msg.isDeletedForAll) {
            const seenByList = Array.isArray(msg.seenBy) ? msg.seenBy.map(String) : [];
            const isSeenByRecipient = recipientUidStr !== "" && seenByList.includes(recipientUidStr);

            if (failedTransmissionFlag) {
                dynamicTicksLayoutHTML = `
                    <span class="msg-status-indicator" title="Failed to send">
                        <span class="msg-status-failed-badge" aria-label="Failed">!</span>
                    </span>
                `;
            } else if (isSeenByRecipient) {
                dynamicTicksLayoutHTML = `
                    <span class="msg-status-indicator" title="Seen">
                        <img src="${escapeText(recipientAvatarSrc)}" class="msg-status-seen-avatar" alt="Seen">
                    </span>
                `;
            } else {
                dynamicTicksLayoutHTML = `
                    <span class="msg-status-indicator msg-status-sent" title="Sent" aria-label="Sent">✓</span>
                `;
            }
        }

        if (msg.isDeletedForAll) {
            bodyLayoutHTML = `<p style="word-break:break-word; font-style:italic; opacity:0.75;">This message was deleted</p>`;
        } else if (msg.isFile) {
            if (msg.isImage && safeMediaUrl) {
                bodyLayoutHTML = `
                    <div style="display: block;">
                        <img src="${safeMediaUrl}" class="msg-image-preview" style="max-width: 200px; max-height: 200px; border-radius: 6px; display: block; margin-bottom: 4px;" alt="${safeText || "Image File Payload"}">
                        <p style="word-break:break-word; font-size:0.78rem; color:inherit; opacity:0.85; margin:0; display:flex; align-items:center; gap:4px;">🖼️ ${safeText}</p>
                    </div>
                `;
            } else if (msg.isVideo && safeMediaUrl) {
                bodyLayoutHTML = `
                    <div style="display: block; position: relative; max-width: 240px; border-radius: 6px; overflow: hidden; background: #000; margin-bottom: 4px;">
                        <video src="${safeMediaUrl}" style="width: 100%; height: auto; display: block; pointer-events: none;" preload="metadata"></video>
                        <div style="position: absolute; top:0; left:0; width:100%; height:100%; display:flex; align-items:center; justify-content:center; background: rgba(0,0,0,0.35);">
                            <span style="font-size: 2rem; color: #fff; opacity: 0.85;">▶</span>
                        </div>
                    </div>
                    <p style="word-break:break-word; font-size:0.78rem; color:inherit; opacity:0.85; margin:0; display:flex; align-items:center; gap:4px;">🎥 ${safeText}</p>
                `;
            } else {
                let documentBadgeSVGHTML = "";
                const rawName = String(msg.text || "");
                const extensionToken = rawName.includes(".") ? rawName.split(".").pop().toLowerCase() : "";

                if (extensionToken === "pdf") {
                    documentBadgeSVGHTML = `
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="margin-bottom:2px;">
                            <path d="M19 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3ZM11.5 9.5C11.5 10.33 10.83 11 10 11H8.5V12.5H7V7H10C10.83 7 11.5 7.67 11.5 8.5V9.5ZM17 8.5C17 9.88 15.88 11 14.5 11H13V7H14.5C15.88 7 17 8.12 17 8.5ZM21 15H19.5V14H21V12.5H19.5V11.5H21V10H18V16H21V15Z" fill="#E53E3E"/>
                            <path d="M8.5 8.5H10V9.5H8.5V8.5ZM14.5 8.5H15.5V9.5H14.5V8.5Z" fill="#E53E3E"/>
                        </svg>`;
                } else if (extensionToken === "txt") {
                    documentBadgeSVGHTML = `
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="margin-bottom:2px;">
                            <path d="M14 2H6C4.9 2 4 2.9 4 4V20C4 21.1 4.9 22 6 22H18C19.1 22 20 21.1 20 20V8L14 2ZM16 18H8V16H16V18ZM16 14H8V12H16V14ZM13 9V3.5L18.5 9H13Z" fill="#4A5568"/>
                        </svg>`;
                } else {
                    documentBadgeSVGHTML = `
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="margin-bottom:2px;">
                            <path d="M14 2H6C4.9 2 4.01 2.9 4.01 4L4 20C4 21.1 4.9 22 6 22H18C19.1 22 20 21.1 20 20V8L14 2ZM12 18C9.79 18 8 16.21 8 14C8 11.79 9.79 10 12 10C14.21 10 16 11.79 16 14C16 16.21 14.21 18 12 18Z" fill="#3182CE"/>
                        </svg>`;
                }

                bodyLayoutHTML = `
                    <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; background: rgba(0,0,0,0.05); padding: 10px; border-radius: 6px; min-width: 120px;">
                        ${documentBadgeSVGHTML}
                        <p style="word-break:break-word; font-weight:600; font-size:0.82rem; margin:4px 0 0 0; text-align:center;">${safeText}</p>
                    </div>
                `;
            }

            if (!failedTransmissionFlag && safeMediaUrl) {
                downloadControlHTML = `<button class="msg-action-btn" onclick="executeMessageFileDownloadTracker('${safeMid}')">📥 Download</button>`;
            }
        } else {
            bodyLayoutHTML = `<p style="word-break:break-word;">${safeText}</p>`;
        }

        let quotedReplyHTML = "";
        if (msg.replyTo && !msg.isDeletedForAll) {
            const qMid = escapeText(msg.replyTo.mid || "");
            const qSender = escapeText(msg.replyTo.senderName || "User");
            const qText = escapeText(msg.replyTo.text || "");
            quotedReplyHTML = `
                <div class="msg-quoted-reply-box" onclick="event.stopPropagation(); scrollToQuotedChatMessage('${qMid}')">
                    <div class="msg-quoted-sender">${qSender}</div>
                    <div class="msg-quoted-snippet">${qText}</div>
                </div>
            `;
        }

        let attachedProductHTML = "";
        if (msg.attachedProduct && !msg.isDeletedForAll) {
            const pPid = escapeText(msg.attachedProduct.pid || "");
            const pName = escapeText(msg.attachedProduct.name || "Product");
            const pCurrency = escapeText(msg.attachedProduct.currency || "₦");
            const pPrice = Number(msg.attachedProduct.price || 0).toLocaleString();
            const pImg = isSafeMediaSrc(msg.attachedProduct.coverPhoto)
                ? escapeText(msg.attachedProduct.coverPhoto)
                : "assets/placeholder-product.png";

            attachedProductHTML = `
                <div class="msg-product-attachment-card" onclick="event.stopPropagation(); launchComprehensiveProductSpecificationsExpandedModalView('${pPid}')">
                    <img src="${pImg}" alt="${pName}">
                    <div class="msg-product-card-meta">
                        <div class="msg-product-card-title">${pName}</div>
                        <div class="msg-product-card-price">${pCurrency}${pPrice}</div>
                        <div class="msg-product-card-cta">Tap to view product details →</div>
                    </div>
                </div>
            `;
        }

        let deleteForAllControlHTML = "";
        let retryControlHTML = "";

        if (failedTransmissionFlag) {
            retryControlHTML = `<button class="msg-action-btn" style="color:#e53e3e; font-weight:700;" onclick="executeRetryMessageTransmissionPipeline('${safeMid}')">🔄 Retry</button>`;
        } else if (outboundFlagCondition && !msg.isDeletedForAll) {
            deleteForAllControlHTML = `<button class="msg-action-btn" style="color:#c53030; font-weight:700;" onclick="executeSelectedBubbleMessagePurgeForAll('${safeMid}')">💥 Delete for All</button>`;
        }

        let actionControlsMenuHTML = "";
        if (!msg.isDeletedForAll) {
            actionControlsMenuHTML = `
                <div class="msg-hover-actions">
                    ${retryControlHTML}
                    <button class="msg-action-btn" onclick="setChatReplyContext('${safeMid}')">↩️ Reply</button>
                    <button class="msg-action-btn" onclick="executeMessageTextCopyClipboard('${safeMid}')">📋 Copy</button>
                    ${downloadControlHTML}
                    <button class="msg-action-btn" style="color:#9b2c2c;" onclick="executeSelectedBubbleMessagePurge('${safeMid}')">🗑️ Delete</button>
                    ${deleteForAllControlHTML}
                </div>
            `;
        }

        const formattedTimeLabel = escapeText(formatChatMessageTime(msg));

        bubbleWrapperElementNode.innerHTML = `
            ${quotedReplyHTML}
            ${attachedProductHTML}
            ${bodyLayoutHTML}
            <div class="msg-meta-row">
                <span>${formattedTimeLabel}</span>
                ${dynamicTicksLayoutHTML}
            </div>
            ${actionControlsMenuHTML}
        `;
        streamTargetBoxNode.appendChild(bubbleWrapperElementNode);
    });

    if (wasNearBottom || streamTargetBoxNode.scrollTop === 0) {
        streamTargetBoxNode.scrollTop = streamTargetBoxNode.scrollHeight;
    }
}

async function sendChatMessageDirect() {
    const textInputNodeElement = document.getElementById("chat-text-input-field");
    if (!textInputNodeElement) return;

    const enteredMessageTextString = textInputNodeElement.value.trim();
    const currentUid = APP_STATE?.currentUser?.uid || APP_STATE?.currentUser?.id;
    const targetUid = APP_STATE?.activeChatTargetUserHash;

    if (enteredMessageTextString === "" || !currentUid || !targetUid) return;

    const currentUidStr = String(currentUid);
    const targetUidStr = String(targetUid);

    if (targetUidStr === "broadcast_personal" || targetUidStr === "broadcast_business") {
        if (typeof executeSystemWideBroadcastTransmission === "function") {
            executeSystemWideBroadcastTransmission(enteredMessageTextString, null);
        }
        textInputNodeElement.value = "";
        return;
    }

    if (!Array.isArray(SYSTEM_DATABASE.chats)) {
        SYSTEM_DATABASE.chats = [];
    }

    let operationalThreadRecordData = SYSTEM_DATABASE.chats.find(c =>
        Array.isArray(c.dynamicParticipants) &&
        c.dynamicParticipants.map(String).includes(currentUidStr) &&
        c.dynamicParticipants.map(String).includes(targetUidStr)
    );

    // --- FEATURE: ENFORCE MAX 2 TEXT MESSAGES BEFORE ADMIN REPLY ---
    if (targetUidStr === "admin" && currentUidStr !== "admin") {
        const quota = getUnansweredAdminSupportQuota(operationalThreadRecordData, currentUidStr);
        if (!quota.canSendText) {
            if (typeof showTopRightToast === "function") {
                showTopRightToast(
                    "You have reached the limit of 2 text messages. Please wait for Fort Mart Support to reply before sending more.",
                    "error"
                );
            }
            return;
        }
    }

    const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
    const nowIso = new Date().toISOString();
    const formattedTimestamp = new Date(nowIso).toLocaleTimeString([], {
        day: "2-digit",
        month: "2-digit",
        year: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    });

    if (!operationalThreadRecordData) {
        const newChatId = `chat_${currentUidStr}_${targetUidStr}_${Date.now()}`;
        const participants = [currentUidStr, targetUidStr];

        operationalThreadRecordData = {
            chatId: newChatId,
            dynamicParticipants: participants,
            messageLog: []
        };
        SYSTEM_DATABASE.chats.push(operationalThreadRecordData);

        if (db) {
            const { data: createdThread, error: threadErr } = await db
                .from("chat_threads")
                .insert([{
                    chat_id: newChatId,
                    participant_a: currentUidStr,
                    participant_b: targetUidStr,
                    participants,
                    created_at: nowIso,
                    updated_at: nowIso
                }])
                .select()
                .maybeSingle();

            if (threadErr) {
                console.error("Failed to create chat_thread before sending:", threadErr.message);
            } else if (createdThread?.chat_id) {
                operationalThreadRecordData.chatId = createdThread.chat_id;
            }
        }
    }

    // Capture active reply / product context before clearing
    const replyPayload = APP_STATE.activeReplyToMessage ? { ...APP_STATE.activeReplyToMessage } : null;
    const productPayload = APP_STATE.activeAttachedProduct ? { ...APP_STATE.activeAttachedProduct } : null;

    const generatedMessageInstance = {
        mid: "m_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
        senderUid: currentUidStr,
        text: enteredMessageTextString,
        replyTo: replyPayload,
        attachedProduct: productPayload,
        createdAt: nowIso,
        timestamp: formattedTimestamp,
        status: "sending"
    };

    operationalThreadRecordData.messageLog.push(generatedMessageInstance);
    textInputNodeElement.value = "";
    if (typeof clearActiveChatComposerContext === "function") {
        clearActiveChatComposerContext();
    }

    if (typeof renderUserConversationsLogRoster === "function") {
        renderUserConversationsLogRoster();
    }
    if (typeof refreshMessengerActiveStreamBubblesDisplayList === "function") {
        refreshMessengerActiveStreamBubblesDisplayList();
    }

    if (!db) {
        generatedMessageInstance.status = "failed";
        if (typeof refreshMessengerActiveStreamBubblesDisplayList === "function") {
            refreshMessengerActiveStreamBubblesDisplayList();
        }
        return;
    }

    const threadId = operationalThreadRecordData.chatId;

    const { error: insertErr } = await db
        .from("chat_messages")
        .insert([{
            mid: generatedMessageInstance.mid,
            chat_id: threadId,
            sender_uid: currentUidStr,
            text: enteredMessageTextString,
            reply_to: replyPayload,
            attached_product: productPayload,
            is_file: false,
            is_image: false,
            is_video: false,
            file_url: null,
            file_path: null,
            deleted_by: [],
            is_deleted_for_all: false,
            created_at: nowIso,
            display_timestamp: formattedTimestamp
        }]);

    if (insertErr) {
        console.error("Failed to insert message into chat_messages:", insertErr.message);
        generatedMessageInstance.status = "failed";
        if (typeof showTopRightToast === "function") {
            showTopRightToast("Message failed to send. Tap Retry on the bubble.", "error");
        }
    } else {
        delete generatedMessageInstance.status;
        await db
            .from("chat_threads")
            .update({ updated_at: nowIso })
            .eq("chat_id", threadId);

        if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
            syncPlatformDatabaseStateToWebStorage();
        }
        if (typeof executeAutoReplyEvaluationProcessFrame === "function") {
            executeAutoReplyEvaluationProcessFrame(operationalThreadRecordData);
        }
    }

    if (typeof renderUserConversationsLogRoster === "function") {
        renderUserConversationsLogRoster();
    }
    if (typeof refreshMessengerActiveStreamBubblesDisplayList === "function") {
        refreshMessengerActiveStreamBubblesDisplayList();
    }
}

// --- FEATURE: RETRY DISPATCH CHANNEL RE-TRIGGER PIPELINE ---
async function executeRetryMessageTransmissionPipeline(messageIdentifierKey) {
    const currentUid = APP_STATE?.currentUser?.uid || APP_STATE?.currentUser?.id;
    const targetUid = APP_STATE?.activeChatTargetUserHash;
    if (!currentUid || !targetUid || !messageIdentifierKey) return;

    const currentUidStr = String(currentUid);
    const targetUidStr = String(targetUid);

    const chatsList = Array.isArray(SYSTEM_DATABASE?.chats) ? SYSTEM_DATABASE.chats : [];
    const operationalThreadRecordData = chatsList.find(c =>
        Array.isArray(c.dynamicParticipants) &&
        c.dynamicParticipants.map(String).includes(currentUidStr) &&
        c.dynamicParticipants.map(String).includes(targetUidStr)
    );
    if (!operationalThreadRecordData || !Array.isArray(operationalThreadRecordData.messageLog)) return;

    const targetFailedMessageNode = operationalThreadRecordData.messageLog.find(
        m => m && String(m.mid) === String(messageIdentifierKey)
    );
    if (!targetFailedMessageNode || targetFailedMessageNode.status !== "failed") return;

    const nowIso = new Date().toISOString();
    const formattedTimestamp = new Date(nowIso).toLocaleTimeString([], {
        day: "2-digit",
        month: "2-digit",
        year: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    });

    targetFailedMessageNode.createdAt = nowIso;
    targetFailedMessageNode.timestamp = formattedTimestamp;
    targetFailedMessageNode.status = "sending";

    if (typeof renderUserConversationsLogRoster === "function") {
        renderUserConversationsLogRoster();
    }
    if (typeof refreshMessengerActiveStreamBubblesDisplayList === "function") {
        refreshMessengerActiveStreamBubblesDisplayList();
    }

    const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
    if (!db) {
        targetFailedMessageNode.status = "failed";
        if (typeof refreshMessengerActiveStreamBubblesDisplayList === "function") {
            refreshMessengerActiveStreamBubblesDisplayList();
        }
        return;
    }

    let threadId = operationalThreadRecordData.chatId;
    if (!threadId) {
        threadId = `chat_${currentUidStr}_${targetUidStr}_${Date.now()}`;
        operationalThreadRecordData.chatId = threadId;
        await db
            .from("chat_threads")
            .insert([{
                chat_id: threadId,
                participant_a: currentUidStr,
                participant_b: targetUidStr,
                participants: [currentUidStr, targetUidStr],
                created_at: nowIso,
                updated_at: nowIso
            }]);
    }

    const isFile = Boolean(targetFailedMessageNode.isFile);
    const isImage = Boolean(targetFailedMessageNode.isImage);
    const isVideo = Boolean(targetFailedMessageNode.isVideo);

    let fileUrl = targetFailedMessageNode.fileUrl || null;
    let filePath = targetFailedMessageNode.filePath || null;

    if (isFile && !fileUrl && targetFailedMessageNode.fileData && typeof uploadChatAttachmentToSupabaseStorage === "function") {
        fileUrl = await uploadChatAttachmentToSupabaseStorage(
            targetFailedMessageNode.fileData,
            targetFailedMessageNode.text || "attachment"
        );
    }

    const { error: insertErr } = await db
        .from("chat_messages")
        .upsert([{
            mid: String(targetFailedMessageNode.mid),
            chat_id: threadId,
            sender_uid: String(targetFailedMessageNode.senderUid || currentUidStr),
            text: targetFailedMessageNode.text || "",
            is_file: isFile,
            is_image: isImage,
            is_video: isVideo,
            file_url: fileUrl,
            file_path: filePath,
            deleted_by: Array.isArray(targetFailedMessageNode.deletedBy) ? targetFailedMessageNode.deletedBy : [],
            is_deleted_for_all: Boolean(targetFailedMessageNode.isDeletedForAll),
            created_at: nowIso,
            display_timestamp: formattedTimestamp
        }], { onConflict: "mid" });

    if (insertErr) {
        console.error("Retry failed to insert message into chat_messages:", insertErr.message);
        targetFailedMessageNode.status = "failed";
        if (typeof showTopRightToast === "function") {
            showTopRightToast("Retry failed. Please check your connection.", "error");
        }
    } else {
        delete targetFailedMessageNode.status;
        if (fileUrl) targetFailedMessageNode.fileUrl = fileUrl;
        if (filePath) targetFailedMessageNode.filePath = filePath;

        await db
            .from("chat_threads")
            .update({ updated_at: nowIso })
            .eq("chat_id", threadId);

        if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
            syncPlatformDatabaseStateToWebStorage();
        }
        if (typeof showTopRightToast === "function") {
            showTopRightToast("Message resent successfully.", "success");
        }
    }

    if (typeof renderUserConversationsLogRoster === "function") {
        renderUserConversationsLogRoster();
    }
    if (typeof refreshMessengerActiveStreamBubblesDisplayList === "function") {
        refreshMessengerActiveStreamBubblesDisplayList();
    }
}

/**
 * File System Interface Operations Hooks Definitions
 */
function triggerMessageAttachedFileBrowserLink() {
    const targetFileInputNode = document.getElementById("chat-message-file-attachment-input");
    if (targetFileInputNode) {
        targetFileInputNode.click();
    }
}

async function handleMessageAttachedFileSelectionEvent(inputNodeContextElement) {
    if (!inputNodeContextElement || !inputNodeContextElement.files || inputNodeContextElement.files.length === 0) return;

    const singleFileReference = inputNodeContextElement.files[0];
    inputNodeContextElement.value = "";

    const currentUid = String(APP_STATE?.currentUser?.uid || APP_STATE?.currentUser?.id || "");
    const targetUid = String(APP_STATE?.activeChatTargetUserHash || "");
    if (!currentUid || !targetUid) return;

    const isImage = singleFileReference.type.startsWith("image/");
    const isVideo = singleFileReference.type.startsWith("video/");

    // Capture active reply / product context before clearing
    const replyPayload = APP_STATE?.activeReplyToMessage ? { ...APP_STATE.activeReplyToMessage } : null;
    const productPayload = APP_STATE?.activeAttachedProduct ? { ...APP_STATE.activeAttachedProduct } : null;

    // Broadcast flow
    if (targetUid === "broadcast_personal" || targetUid === "broadcast_business") {
        const fileDataUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = e => resolve(e.target.result);
            reader.onerror = reject;
            reader.readAsDataURL(singleFileReference);
        });

        if (typeof executeSystemWideBroadcastTransmission === "function") {
            executeSystemWideBroadcastTransmission(singleFileReference.name, {
                isFile: true,
                isImage,
                isVideo,
                fileData: fileDataUrl,
                replyTo: replyPayload,
                attachedProduct: productPayload
            });
        }

        if (typeof clearActiveChatComposerContext === "function") {
            clearActiveChatComposerContext();
        }
        return;
    }

    if (!Array.isArray(SYSTEM_DATABASE.chats)) {
        SYSTEM_DATABASE.chats = [];
    }

    let thread = SYSTEM_DATABASE.chats.find(c =>
        Array.isArray(c.dynamicParticipants) &&
        c.dynamicParticipants.map(String).includes(currentUid) &&
        c.dynamicParticipants.map(String).includes(targetUid)
    );

    // --- FEATURE: ENFORCE MAX 1 FILE ATTACHMENT BEFORE ADMIN REPLY ---
    if (targetUid === "admin" && currentUid !== "admin") {
        const quota = getUnansweredAdminSupportQuota(thread, currentUid);
        if (!quota.canSendFile) {
            if (typeof showTopRightToast === "function") {
                showTopRightToast(
                    "You have already attached 1 file. Please wait for Fort Mart Support to reply before sending another file.",
                    "error"
                );
            }
            return;
        }
    }

    const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
    const nowIso = new Date().toISOString();
    const formattedTimestamp = new Date(nowIso).toLocaleTimeString([], {
        day: "2-digit",
        month: "2-digit",
        year: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    });

    if (!thread) {
        const newChatId = `chat_${currentUid}_${targetUid}_${Date.now()}`;
        const participants = [currentUid, targetUid];
        thread = {
            chatId: newChatId,
            dynamicParticipants: participants,
            messageLog: []
        };
        SYSTEM_DATABASE.chats.push(thread);

        if (db) {
            const { data: createdThread, error: threadErr } = await db
                .from("chat_threads")
                .insert([{
                    chat_id: newChatId,
                    participant_a: currentUid,
                    participant_b: targetUid,
                    participants,
                    created_at: nowIso,
                    updated_at: nowIso
                }])
                .select()
                .maybeSingle();

            if (threadErr) {
                console.error("Failed to create chat_thread for attachment:", threadErr.message);
            } else if (createdThread?.chat_id) {
                thread.chatId = createdThread.chat_id;
            }
        }
    }

    const mid = "m_file_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
    const localMessage = {
        mid,
        senderUid: currentUid,
        text: singleFileReference.name,
        replyTo: replyPayload,
        attachedProduct: productPayload,
        isFile: true,
        isImage,
        isVideo,
        fileUrl: "",
        filePath: null,
        fileData: "",
        createdAt: nowIso,
        timestamp: formattedTimestamp,
        status: "sending"
    };

    thread.messageLog.push(localMessage);

    if (typeof clearActiveChatComposerContext === "function") {
        clearActiveChatComposerContext();
    }
    if (typeof renderUserConversationsLogRoster === "function") renderUserConversationsLogRoster();
    if (typeof refreshMessengerActiveStreamBubblesDisplayList === "function") refreshMessengerActiveStreamBubblesDisplayList();

    let uploadedUrl = "";
    if (typeof uploadChatAttachmentToSupabaseStorage === "function") {
        uploadedUrl = await uploadChatAttachmentToSupabaseStorage(singleFileReference, singleFileReference.name);
    }

    if (uploadedUrl) {
        localMessage.fileUrl = uploadedUrl;
        localMessage.fileData = uploadedUrl;
    } else {
        localMessage.fileData = await new Promise(resolve => {
            const reader = new FileReader();
            reader.onload = e => resolve(e.target.result || "");
            reader.onerror = () => resolve("");
            reader.readAsDataURL(singleFileReference);
        });
    }

    if (!db || !uploadedUrl) {
        localMessage.status = "failed";
        if (typeof showTopRightToast === "function") {
            showTopRightToast("Attachment upload failed. Tap Retry on the message.", "error");
        }
        if (typeof refreshMessengerActiveStreamBubblesDisplayList === "function") refreshMessengerActiveStreamBubblesDisplayList();
        return;
    }

    const { error: insertErr } = await db
        .from("chat_messages")
        .insert([{
            mid,
            chat_id: thread.chatId,
            sender_uid: currentUid,
            text: singleFileReference.name,
            reply_to: replyPayload,
            attached_product: productPayload,
            is_file: true,
            is_image: isImage,
            is_video: isVideo,
            file_url: uploadedUrl,
            file_path: localMessage.filePath,
            deleted_by: [],
            is_deleted_for_all: false,
            created_at: nowIso,
            display_timestamp: formattedTimestamp
        }]);

    if (insertErr) {
        console.error("Failed to save file message to chat_messages:", insertErr.message);
        localMessage.status = "failed";
        if (typeof showTopRightToast === "function") {
            showTopRightToast("Failed to send attachment. Tap Retry on the message.", "error");
        }
    } else {
        delete localMessage.status;
        await db
            .from("chat_threads")
            .update({ updated_at: nowIso })
            .eq("chat_id", thread.chatId);

        if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
            syncPlatformDatabaseStateToWebStorage();
        }
        if (typeof executeAutoReplyEvaluationProcessFrame === "function") {
            executeAutoReplyEvaluationProcessFrame(thread);
        }
    }

    if (typeof renderUserConversationsLogRoster === "function") renderUserConversationsLogRoster();
    if (typeof refreshMessengerActiveStreamBubblesDisplayList === "function") refreshMessengerActiveStreamBubblesDisplayList();
}

/**
 * --- FEATURE: ADMIN BROADCAST ROUTING SYSTEM ENGINE ---
 */
async function executeSystemWideBroadcastTransmission(textPayloadString, filePackageConfigObject) {
    const targetGroupString = APP_STATE.activeChatTargetUserHash === 'broadcast_personal' ? 'personal' : 'business';
    const usersList = Array.isArray(SYSTEM_DATABASE.users) ? SYSTEM_DATABASE.users : [];

    const destinationAccountsArray = usersList.filter(u => {
        if (!u) return false;
        const uid = String(u.uid || u.id || '');
        const accType = u.accountType || u.account_type;
        return uid && uid !== 'admin' && accType === targetGroupString;
    });

    if (destinationAccountsArray.length === 0) {
        if (typeof showTopRightToast === "function") {
            showTopRightToast("Broadcast processing aborted. There are no target accounts.", "error");
        }
        return;
    }

    if (!Array.isArray(SYSTEM_DATABASE.chats)) {
        SYSTEM_DATABASE.chats = [];
    }

    const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
    const nowIso = new Date().toISOString();
    const formattedTimestamp = new Date(nowIso).toLocaleTimeString([], {
        day: '2-digit',
        month: '2-digit',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });

    let uploadedFileUrl = null;
    const isFile = Boolean(filePackageConfigObject && filePackageConfigObject.isFile);
    const isImage = Boolean(filePackageConfigObject && filePackageConfigObject.isImage);
    const isVideo = Boolean(filePackageConfigObject && filePackageConfigObject.isVideo);

    if (isFile && filePackageConfigObject.fileData) {
        if (typeof uploadChatAttachmentToSupabaseStorage === "function") {
            uploadedFileUrl = await uploadChatAttachmentToSupabaseStorage(
                filePackageConfigObject.fileData,
                textPayloadString || "broadcast_attachment"
            );
        }
        if (!uploadedFileUrl) {
            if (typeof showTopRightToast === "function") {
                showTopRightToast("Broadcast attachment upload failed. Broadcast aborted.", "error");
            }
            return;
        }
    }

    const threadUpserts = [];
    const messageInserts = [];
    const batchStamp = Date.now();

    destinationAccountsArray.forEach((profileRecord, arrayIndex) => {
        const targetUid = String(profileRecord.uid || profileRecord.id);

        let uniqueTargetThreadNode = SYSTEM_DATABASE.chats.find(c =>
            Array.isArray(c.dynamicParticipants) &&
            c.dynamicParticipants.map(String).includes('admin') &&
            c.dynamicParticipants.map(String).includes(targetUid)
        );

        if (!uniqueTargetThreadNode) {
            uniqueTargetThreadNode = {
                chatId: `chat_admin_${targetUid}`,
                dynamicParticipants: ['admin', targetUid],
                messageLog: []
            };
            SYSTEM_DATABASE.chats.push(uniqueTargetThreadNode);
        }

        threadUpserts.push({
            chat_id: uniqueTargetThreadNode.chatId,
            participant_a: 'admin',
            participant_b: targetUid,
            participants: ['admin', targetUid],
            created_at: nowIso,
            updated_at: nowIso
        });

        const mid = `m_bcast_${batchStamp}_${arrayIndex}`;
        const localMessageData = {
            mid,
            senderUid: 'admin',
            text: textPayloadString,
            createdAt: nowIso,
            timestamp: formattedTimestamp
        };

        if (isFile) {
            localMessageData.isFile = true;
            localMessageData.isImage = isImage;
            localMessageData.isVideo = isVideo;
            localMessageData.fileUrl = uploadedFileUrl;
            localMessageData.fileData = uploadedFileUrl;
        }

        uniqueTargetThreadNode.messageLog.push(localMessageData);

        messageInserts.push({
            mid,
            chat_id: uniqueTargetThreadNode.chatId,
            sender_uid: 'admin',
            text: textPayloadString,
            is_file: isFile,
            is_image: isImage,
            is_video: isVideo,
            file_url: uploadedFileUrl,
            file_path: null,
            deleted_by: [],
            is_deleted_for_all: false,
            created_at: nowIso,
            display_timestamp: formattedTimestamp
        });
    });

    if (db) {
        const { error: threadErr } = await db
            .from("chat_threads")
            .upsert(threadUpserts, { onConflict: "chat_id" });

        if (threadErr) {
            console.error("Failed to sync broadcast threads to Supabase:", threadErr.message);
        }

        const { error: msgErr } = await db
            .from("chat_messages")
            .insert(messageInserts);

        if (msgErr) {
            console.error("Failed to insert broadcast messages into Supabase:", msgErr.message);
            if (typeof showTopRightToast === "function") {
                showTopRightToast("Broadcast saved locally, but failed to sync to Supabase.", "error");
            }
        }
    }

    if (typeof showTopRightToast === "function") {
        showTopRightToast(
            `Broadcast routed successfully to all ${destinationAccountsArray.length} active ${targetGroupString} profile logs.`,
            "success"
        );
    }

    if (typeof renderUserConversationsLogRoster === "function") {
        renderUserConversationsLogRoster();
    }
    if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
        syncPlatformDatabaseStateToWebStorage();
    }
}

function executeMessageTextCopyClipboard(messageIdentifierKey) {
    const currentUid = String(APP_STATE?.currentUser?.uid || APP_STATE?.currentUser?.id || "");
    const targetUid = String(APP_STATE?.activeChatTargetUserHash || "");
    const chatsList = Array.isArray(SYSTEM_DATABASE?.chats) ? SYSTEM_DATABASE.chats : [];

    if (!currentUid || !targetUid || !messageIdentifierKey) return;

    const operationalThreadRecordData = chatsList.find(c =>
        Array.isArray(c?.dynamicParticipants) &&
        c.dynamicParticipants.map(String).includes(currentUid) &&
        c.dynamicParticipants.map(String).includes(targetUid)
    );
    if (!operationalThreadRecordData || !Array.isArray(operationalThreadRecordData.messageLog)) return;

    const exactMessagePayloadMatch = operationalThreadRecordData.messageLog.find(
        m => m && String(m.mid) === String(messageIdentifierKey)
    );
    if (!exactMessagePayloadMatch || exactMessagePayloadMatch.isDeletedForAll) return;

    const textToCopy = String(exactMessagePayloadMatch.text ?? "");
    if (!textToCopy) {
        if (typeof showTopRightToast === "function") {
            showTopRightToast("Nothing to copy on this message.", "info");
        }
        return;
    }

    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
        console.error("Clipboard API is unavailable in this browser context.");
        if (typeof showTopRightToast === "function") {
            showTopRightToast("Clipboard access is unavailable here.", "error");
        }
        return;
    }

    navigator.clipboard.writeText(textToCopy)
        .then(() => {
            if (typeof showTopRightToast === "function") {
                showTopRightToast("Text Copied Successfully", "success");
            }
        })
        .catch(err => {
            console.error("System Matrix Clipboard Exception Handling Log:", err);
            if (typeof showTopRightToast === "function") {
                showTopRightToast("Failed to copy text to clipboard.", "error");
            }
        });
}

// --- FEATURE: SINGLE-USER PERSISTENT SELECTION PURGE ---
async function executeSelectedBubbleMessagePurge(messageIdentifierKey) {
    const currentUid = String(APP_STATE?.currentUser?.uid || APP_STATE?.currentUser?.id || "");
    const targetUid = String(APP_STATE?.activeChatTargetUserHash || "");
    if (!currentUid || !targetUid || !messageIdentifierKey) return;

    const chatsList = Array.isArray(SYSTEM_DATABASE?.chats) ? SYSTEM_DATABASE.chats : [];
    const operationalThreadRecordData = chatsList.find(c =>
        Array.isArray(c?.dynamicParticipants) &&
        c.dynamicParticipants.map(String).includes(currentUid) &&
        c.dynamicParticipants.map(String).includes(targetUid)
    );
    if (!operationalThreadRecordData || !Array.isArray(operationalThreadRecordData.messageLog)) return;

    const exactMessagePayloadMatch = operationalThreadRecordData.messageLog.find(
        m => m && String(m.mid) === String(messageIdentifierKey)
    );
    if (!exactMessagePayloadMatch) return;

    const previousDeletedBy = Array.isArray(exactMessagePayloadMatch.deletedBy)
        ? [...exactMessagePayloadMatch.deletedBy]
        : [];

    const nextDeletedBy = Array.from(new Set([...previousDeletedBy.map(String), currentUid]));
    exactMessagePayloadMatch.deletedBy = nextDeletedBy;

    // 1. Update local UI immediately
    if (typeof renderUserConversationsLogRoster === "function") {
        renderUserConversationsLogRoster();
    }
    if (typeof refreshMessengerActiveStreamBubblesDisplayList === "function") {
        refreshMessengerActiveStreamBubblesDisplayList();
    }

    // 2. Persist deleted_by to Supabase chat_messages
    const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
    if (!db) {
        if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
            syncPlatformDatabaseStateToWebStorage();
        }
        return;
    }

    const { error: updateErr } = await db
        .from("chat_messages")
        .update({ deleted_by: nextDeletedBy })
        .eq("mid", String(exactMessagePayloadMatch.mid));

    if (updateErr) {
        console.error("Failed to persist message deletion to Supabase:", updateErr.message);
        exactMessagePayloadMatch.deletedBy = previousDeletedBy;
        if (typeof showTopRightToast === "function") {
            showTopRightToast("Could not save deletion to server. Please try again.", "error");
        }
        if (typeof renderUserConversationsLogRoster === "function") {
            renderUserConversationsLogRoster();
        }
        if (typeof refreshMessengerActiveStreamBubblesDisplayList === "function") {
            refreshMessengerActiveStreamBubblesDisplayList();
        }
        return;
    }

    if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
        syncPlatformDatabaseStateToWebStorage();
    }
}

// --- FEATURE: DELETE FOR ALL MUTATION ROUTINE ---
async function executeSelectedBubbleMessagePurgeForAll(messageIdentifierKey) {
    const currentUid = String(APP_STATE?.currentUser?.uid || APP_STATE?.currentUser?.id || "");
    const targetUid = String(APP_STATE?.activeChatTargetUserHash || "");
    if (!currentUid || !targetUid || !messageIdentifierKey) return;

    const chatsList = Array.isArray(SYSTEM_DATABASE?.chats) ? SYSTEM_DATABASE.chats : [];
    const operationalThreadRecordData = chatsList.find(c =>
        Array.isArray(c?.dynamicParticipants) &&
        c.dynamicParticipants.map(String).includes(currentUid) &&
        c.dynamicParticipants.map(String).includes(targetUid)
    );
    if (!operationalThreadRecordData || !Array.isArray(operationalThreadRecordData.messageLog)) return;

    const exactMessagePayloadMatch = operationalThreadRecordData.messageLog.find(
        m => m && String(m.mid) === String(messageIdentifierKey)
    );
    if (!exactMessagePayloadMatch) return;

    if (String(exactMessagePayloadMatch.senderUid) !== currentUid) {
        if (typeof showTopRightToast === "function") {
            showTopRightToast("You can only delete your own messages for everyone.", "info");
        }
        return;
    }

    const previousSnapshot = { ...exactMessagePayloadMatch };
    const candidateUrl = previousSnapshot.fileUrl || previousSnapshot.file_url || previousSnapshot.fileData || "";
    const storageFilePath =
        previousSnapshot.filePath ||
        previousSnapshot.file_path ||
        extractChatAttachmentPath(candidateUrl);

    // 1. Optimistically update local message state while keeping the log entry/index intact
    exactMessagePayloadMatch.text = "This message was deleted";
    exactMessagePayloadMatch.isDeletedForAll = true;
    delete exactMessagePayloadMatch.isFile;
    delete exactMessagePayloadMatch.isImage;
    delete exactMessagePayloadMatch.isVideo;
    delete exactMessagePayloadMatch.fileData;
    delete exactMessagePayloadMatch.fileUrl;
    delete exactMessagePayloadMatch.filePath;
    delete exactMessagePayloadMatch.file_url;
    delete exactMessagePayloadMatch.file_path;

    if (typeof renderUserConversationsLogRoster === "function") {
        renderUserConversationsLogRoster();
    }
    if (typeof refreshMessengerActiveStreamBubblesDisplayList === "function") {
        refreshMessengerActiveStreamBubblesDisplayList();
    }

    // 2. Persist "delete for all" mutation to Supabase
    const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
    if (!db) {
        if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
            syncPlatformDatabaseStateToWebStorage();
        }
        return;
    }

    const { error: updateErr } = await db
        .from("chat_messages")
        .update({
            text: "This message was deleted",
            is_deleted_for_all: true,
            is_file: false,
            is_image: false,
            is_video: false,
            file_url: null,
            file_path: null
        })
        .eq("mid", String(exactMessagePayloadMatch.mid));

    if (updateErr) {
        console.error("Failed to sync Delete for All to Supabase:", updateErr.message);
        Object.assign(exactMessagePayloadMatch, previousSnapshot);
        if (typeof showTopRightToast === "function") {
            showTopRightToast("Could not delete message for everyone. Please try again.", "error");
        }
        if (typeof renderUserConversationsLogRoster === "function") {
            renderUserConversationsLogRoster();
        }
        if (typeof refreshMessengerActiveStreamBubblesDisplayList === "function") {
            refreshMessengerActiveStreamBubblesDisplayList();
        }
        return;
    }

    // 3. Remove the attachment object from Supabase Storage using filePath or fileUrl fallback
    if (storageFilePath && db.storage) {
        const { data: removedFiles, error: storageErr } = await db.storage
            .from("chat-attachments")
            .remove([storageFilePath]);

        if (storageErr) {
            console.error("Failed to remove attachment from chat-attachments:", storageErr.message);
        } else {
            console.log("Removed attachment from chat-attachments:", removedFiles);
        }
    } else {
        console.warn("No storage file path could be resolved for message:", exactMessagePayloadMatch.mid);
    }

    if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
        syncPlatformDatabaseStateToWebStorage();
    }
}

async function executeMessageFileDownloadTracker(messageIdentifierKey) {
    const currentUid = String(APP_STATE?.currentUser?.uid || APP_STATE?.currentUser?.id || "");
    const targetUid = String(APP_STATE?.activeChatTargetUserHash || "");
    if (!currentUid || !targetUid || !messageIdentifierKey) return;

    const chatsList = Array.isArray(SYSTEM_DATABASE?.chats) ? SYSTEM_DATABASE.chats : [];
    const operationalThreadRecordData = chatsList.find(c =>
        Array.isArray(c?.dynamicParticipants) &&
        c.dynamicParticipants.map(String).includes(currentUid) &&
        c.dynamicParticipants.map(String).includes(targetUid)
    );
    if (!operationalThreadRecordData || !Array.isArray(operationalThreadRecordData.messageLog)) return;

    const exactMessagePayloadMatch = operationalThreadRecordData.messageLog.find(
        m => m && String(m.mid) === String(messageIdentifierKey)
    );
    if (
        !exactMessagePayloadMatch ||
        exactMessagePayloadMatch.isDeletedForAll ||
        exactMessagePayloadMatch.status === "failed" ||
        !exactMessagePayloadMatch.isFile
    ) {
        return;
    }

    const sourceUrl = exactMessagePayloadMatch.fileUrl || exactMessagePayloadMatch.fileData || "";
    if (!sourceUrl) {
        if (typeof showTopRightToast === "function") {
            showTopRightToast("Attachment file URL is unavailable.", "error");
        }
        return;
    }

    const fileName = exactMessagePayloadMatch.text || "downloaded_file";
    let hrefToUse = sourceUrl;
    let revokeAfterClick = false;

    try {
        if (/^https?:\/\//i.test(sourceUrl)) {
            const response = await fetch(sourceUrl);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const blob = await response.blob();
            hrefToUse = URL.createObjectURL(blob);
            revokeAfterClick = true;
        }

        const structuralAnchorDownloadElement = document.createElement("a");
        structuralAnchorDownloadElement.href = hrefToUse;
        structuralAnchorDownloadElement.download = fileName;
        structuralAnchorDownloadElement.rel = "noopener noreferrer";
        document.body.appendChild(structuralAnchorDownloadElement);
        structuralAnchorDownloadElement.click();
        document.body.removeChild(structuralAnchorDownloadElement);

        if (revokeAfterClick) {
            setTimeout(() => URL.revokeObjectURL(hrefToUse), 1000);
        }
    } catch (err) {
        console.error("Failed to download attachment:", err);
        if (typeof showTopRightToast === "function") {
            showTopRightToast("Could not download file. Opening in a new tab instead.", "info");
        }
        window.open(sourceUrl, "_blank", "noopener,noreferrer");
    }
}

function executeAutoReplyEvaluationProcessFrame(operationalThreadRecordData) {
    if (!operationalThreadRecordData || !Array.isArray(operationalThreadRecordData.messageLog)) {
        return;
    }

    const currentUid = String(APP_STATE?.currentUser?.uid || APP_STATE?.currentUser?.id || "");
    const targetUid = String(APP_STATE?.activeChatTargetUserHash || "");
    if (!currentUid || !targetUid) {
        return;
    }

    // 1. NEVER trigger regular user auto-replies when the Admin is replying to a user
    if (currentUid === "admin") {
        return;
    }

    // 2. ALWAYS trigger the dedicated Fort Mart Support auto-reply when a user messages Admin
    if (targetUid === "admin") {
        const validMessages = operationalThreadRecordData.messageLog.filter(
            m => m && m.status !== "failed" && !m.isDeletedForAll
        );
        if (validMessages.length === 0) return;

        const latestMessage = validMessages[validMessages.length - 1];
        if (String(latestMessage.senderUid) !== currentUid) return;

        // Avoid duplicating the auto-reply if the previous message was already an admin auto-reply
        const prevMessage = validMessages.length > 1 ? validMessages[validMessages.length - 2] : null;
        if (prevMessage && String(prevMessage.mid || "").startsWith("m_admin_auto_")) {
            return;
        }

        setTimeout(async () => {
            const nowIso = new Date().toISOString();
            const formattedTimestamp = new Date(nowIso).toLocaleTimeString([], {
                day: "2-digit",
                month: "2-digit",
                year: "2-digit",
                hour: "2-digit",
                minute: "2-digit"
            });

            const adminAutoReplyMsg = {
                mid: "m_admin_auto_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
                senderUid: "admin",
                text: FORT_MART_SUPPORT_AUTO_REPLY_TEXT,
                createdAt: nowIso,
                timestamp: formattedTimestamp
            };

            operationalThreadRecordData.messageLog.push(adminAutoReplyMsg);

            const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
            if (db && operationalThreadRecordData.chatId) {
                const { error } = await db
                    .from("chat_messages")
                    .insert([{
                        mid: adminAutoReplyMsg.mid,
                        chat_id: operationalThreadRecordData.chatId,
                        sender_uid: "admin",
                        text: adminAutoReplyMsg.text,
                        is_file: false,
                        is_image: false,
                        is_video: false,
                        file_url: null,
                        file_path: null,
                        deleted_by: [],
                        is_deleted_for_all: false,
                        created_at: nowIso,
                        display_timestamp: formattedTimestamp
                    }]);

                if (error) {
                    console.warn("Could not persist admin support auto-reply to Supabase:", error.message);
                }
            }

            if (typeof renderUserConversationsLogRoster === "function") {
                renderUserConversationsLogRoster();
            }
            if (typeof refreshMessengerActiveStreamBubblesDisplayList === "function") {
                refreshMessengerActiveStreamBubblesDisplayList();
            }
            if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
                syncPlatformDatabaseStateToWebStorage();
            }
        }, 1000);

        return;
    }

    // 3. Standard user-to-user auto-reply logic (strictly non-admin chats)
    const usersList = Array.isArray(SYSTEM_DATABASE?.users) ? SYSTEM_DATABASE.users : [];
    const counterpartyAccountProfile = usersList.find(
        u => u && String(u.uid || u.id) === targetUid
    );
    if (!counterpartyAccountProfile) {
        return;
    }

    const { enabled, message } = getUserAutoReplyConfig(counterpartyAccountProfile);
    if (!enabled) {
        return;
    }

    const validMessages = operationalThreadRecordData.messageLog.filter(
        m => m && m.status !== "failed" && !m.isDeletedForAll
    );

    if (validMessages.length === 0) {
        return;
    }

    const latestMessage = validMessages[validMessages.length - 1];
    if (String(latestMessage.senderUid) !== currentUid) {
        return;
    }

    const ONE_DAY_MS = 24 * 60 * 60 * 1000;
    let shouldSendAutoReply = false;

    if (validMessages.length === 1) {
        shouldSendAutoReply = true;
    } else {
        const previousMessage = validMessages[validMessages.length - 2];
        const latestTime = Date.parse(latestMessage.createdAt || "");
        const previousTime = Date.parse(previousMessage.createdAt || "");

        if (!Number.isNaN(latestTime) && !Number.isNaN(previousTime)) {
            if (latestTime - previousTime > ONE_DAY_MS) {
                shouldSendAutoReply = true;
            }
        }
    }

    if (!shouldSendAutoReply) {
        return;
    }

    const displayRecipient =
        counterpartyAccountProfile.businessName ||
        counterpartyAccountProfile.business_name ||
        counterpartyAccountProfile.identityName ||
        counterpartyAccountProfile.identity_name ||
        "this account";

    const personalizedText = message
        .replace(/\{name\}/gi, counterpartyAccountProfile.identityName || counterpartyAccountProfile.identity_name || displayRecipient)
        .replace(/\{business\}/gi, displayRecipient);

    setTimeout(async () => {
        const nowIso = new Date().toISOString();
        const formattedTimestamp = new Date(nowIso).toLocaleTimeString([], {
            day: "2-digit",
            month: "2-digit",
            year: "2-digit",
            hour: "2-digit",
            minute: "2-digit"
        });

        const autoReplyMsg = {
            mid: "m_auto_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
            senderUid: targetUid,
            text: personalizedText,
            createdAt: nowIso,
            timestamp: formattedTimestamp
        };

        operationalThreadRecordData.messageLog.push(autoReplyMsg);

        const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
        if (db && operationalThreadRecordData.chatId) {
            const { error } = await db
                .from("chat_messages")
                .insert([{
                    mid: autoReplyMsg.mid,
                    chat_id: operationalThreadRecordData.chatId,
                    sender_uid: targetUid,
                    text: autoReplyMsg.text,
                    is_file: false,
                    is_image: false,
                    is_video: false,
                    file_url: null,
                    file_path: null,
                    deleted_by: [],
                    is_deleted_for_all: false,
                    created_at: nowIso,
                    display_timestamp: formattedTimestamp
                }]);

            if (error) {
                console.warn("Could not persist auto-reply to Supabase chat_messages:", error.message);
            }
        }

        if (typeof renderUserConversationsLogRoster === "function") {
            renderUserConversationsLogRoster();
        }
        if (typeof refreshMessengerActiveStreamBubblesDisplayList === "function") {
            refreshMessengerActiveStreamBubblesDisplayList();
        }
        if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
            syncPlatformDatabaseStateToWebStorage();
        }
    }, 1500);
}

// --- FEATURE: CLEAR CHAT UNILATERAL RETENTION LOGIC ---
function executeWipeEntireDialogueLogsHistoryContextChain() {
    displayConfirmationModalOverlayAction("Are you sure you want to clear this chat?", async () => {
        const currentUid = String(APP_STATE?.currentUser?.uid || APP_STATE?.currentUser?.id || "");
        const targetUid = String(APP_STATE?.activeChatTargetUserHash || "");
        if (!currentUid || !targetUid) return;

        const chatsList = Array.isArray(SYSTEM_DATABASE?.chats) ? SYSTEM_DATABASE.chats : [];
        const operationalThreadRecordData = chatsList.find(c =>
            Array.isArray(c?.dynamicParticipants) &&
            c.dynamicParticipants.map(String).includes(currentUid) &&
            c.dynamicParticipants.map(String).includes(targetUid)
        );

        if (!operationalThreadRecordData || !Array.isArray(operationalThreadRecordData.messageLog)) {
            return;
        }

        const previousDeletedByMap = new Map();
        const changedMessageIds = [];

        operationalThreadRecordData.messageLog.forEach(msg => {
            if (!msg || !msg.mid) return;
            const currentDeletedBy = Array.isArray(msg.deletedBy)
                ? msg.deletedBy.map(String)
                : [];
            previousDeletedByMap.set(String(msg.mid), [...currentDeletedBy]);

            if (!currentDeletedBy.includes(currentUid)) {
                msg.deletedBy = Array.from(new Set([...currentDeletedBy, currentUid]));
                changedMessageIds.push(String(msg.mid));
            }
        });

        // Optimistically update UI immediately
        if (typeof renderUserConversationsLogRoster === "function") {
            renderUserConversationsLogRoster();
        }
        if (typeof refreshMessengerActiveStreamBubblesDisplayList === "function") {
            refreshMessengerActiveStreamBubblesDisplayList();
        }

        if (changedMessageIds.length === 0) {
            if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
                syncPlatformDatabaseStateToWebStorage();
            }
            return;
        }

        const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
        if (!db) {
            if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
                syncPlatformDatabaseStateToWebStorage();
            }
            return;
        }

        // Persist per-message deleted_by arrays in Supabase
        const updateResults = await Promise.all(
            changedMessageIds.map(mid => {
                const msgObj = operationalThreadRecordData.messageLog.find(m => String(m.mid) === mid);
                return db
                    .from("chat_messages")
                    .update({ deleted_by: msgObj ? msgObj.deletedBy : [currentUid] })
                    .eq("mid", mid);
            })
        );

        const failedUpdate = updateResults.find(res => res && res.error);
        if (failedUpdate) {
            console.error("Failed to persist chat clear to Supabase:", failedUpdate.error.message);

            // Roll back local deletedBy changes on failure
            operationalThreadRecordData.messageLog.forEach(msg => {
                if (msg && previousDeletedByMap.has(String(msg.mid))) {
                    msg.deletedBy = previousDeletedByMap.get(String(msg.mid));
                }
            });

            if (typeof showTopRightToast === "function") {
                showTopRightToast("Could not clear chat on server. Please try again.", "error");
            }
            if (typeof renderUserConversationsLogRoster === "function") {
                renderUserConversationsLogRoster();
            }
            if (typeof refreshMessengerActiveStreamBubblesDisplayList === "function") {
                refreshMessengerActiveStreamBubblesDisplayList();
            }
            return;
        }

        if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
            syncPlatformDatabaseStateToWebStorage();
        }
        if (typeof showTopRightToast === "function") {
            showTopRightToast("Chat cleared.", "success");
        }
    });
}

/**
 * Helper to compress user-uploaded images before base64 conversion.
 * Prevents LocalStorage QuotaExceeded errors (~5MB limit).
 */
function compressImageFile(file, maxWidth = 600, quality = 0.7) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement("canvas");
                let width = img.width;
                let height = img.height;

                if (width > maxWidth) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                }

                canvas.width = width;
                canvas.height = height;

                const ctx = canvas.getContext("2d");
                ctx.drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL("image/jpeg", quality));
            };
            img.onerror = (err) => reject(err);
        };
        reader.onerror = (err) => reject(err);
    });
}

/**
 * Universal Unified Infrastructure Floating Operations System Controller Launcher Method Engine
 */
function handleFloatingActionButtonTrigger() {
    if (!APP_STATE || !APP_STATE.currentUser) {
        if (typeof triggerAuthenticationModalSequence === 'function') {
            triggerAuthenticationModalSequence();
        } else {
            showTopRightToast("Please log in to continue.", "error");
        }
        return;
    }
    
    // Evaluate operational dynamic parameters rules routes contexts relative to view page positions
    if (APP_STATE.currentUser.accountType !== 'business' && APP_STATE.currentUser.uid !== 'admin') {
        if (typeof launchadvertismentofBusinessUpgrade === 'function') {
            launchadvertismentofBusinessUpgrade();
        } else {
            showTopRightToast("Upgrade to a business account to upload products.", "info");
        }
        return;
    }
    
    // Launch the security verification step first
    launchUploadProductPasswordVerificationStep();
}

/**
 * Step 1: Verify account ownership via password authentication
 */
function launchUploadProductPasswordVerificationStep() {
    const modalContentTargetNode = document.getElementById("auth-modal-content");
    if (!modalContentTargetNode) return;

    modalContentTargetNode.innerHTML = `
        <h3>Enter Current Password (Step 1 of 2)</h3>
    
        <div class="form-input-container margin-top-sm">
            <label>Active Password:</label>
            <input type="password" id="upload-verify-password" class="form-field-control" placeholder="Enter password to verify ownership context">
            
            <div id="err-upload-reauth-msg" class="text-danger-alert hidden-node">Incorrect Password</div>
        </div>

        <div style="margin-top: 6px; display: flex; align-items: center; gap: 6px;">
            <input type="checkbox" id="chk-upload-showpass" onchange="toggleFormPasswordFieldVisibility(this, 'upload-verify-password')">
            <label for="chk-upload-showpass" style="font-size: 0.8rem; font-weight: 400; cursor: pointer; user-select: none;">Show Password</label>            
        </div>

        <div class="text-center margin-top-xs">
            <span style="color:var(--fort-blue-light); cursor:pointer; font-size:0.9rem;" onclick="renderForgotPasswordModalWorkflow()">Forgot Password?</span>
        </div>
        <br>
        
        <div class="btn-group">
            <button onclick="closeActiveModalDirectly('auth-modal')" class="btn-gray">Cancel</button> 
            <button onclick="verifyPasswordAndProceed()" class="btn-blue">Verify Password Phrase</button>
        </div>
    `;
    
    const authModal = document.getElementById("auth-modal");
    if (authModal) authModal.classList.add("active");
}

/**
 * Validates Step 1 password against active system state variables and advances to Step 2
 */
function verifyPasswordAndProceed() {
    const passwordInput = document.getElementById("upload-verify-password");
    const errNode = document.getElementById("err-upload-reauth-msg");
    
    if (!passwordInput) return;
    const enteredPassword = passwordInput.value.trim();
    
    if (errNode) errNode.classList.add("hidden-node");
    
    if (!APP_STATE || !APP_STATE.currentUser) {
        showTopRightToast("User session invalid.", "error");
        return;
    }

    // Dynamic password resolution for standard accounts and admins
    const activePassword = APP_STATE.currentUser.secretKey || APP_STATE.currentUser.password;

    if (!activePassword || enteredPassword !== activePassword) { 
        if (errNode) {
            errNode.innerText = "Incorrect Password"; 
            errNode.classList.remove("hidden-node"); 
        } else {
            showTopRightToast("Incorrect Password", "error");
        }
        return;
    }
    
    // Step 1 Success -> Proceed to Step 2 Form Inventory Template Layout
    launchUploadProductInventoryModalFormLayoutShell();
}

/**
 * Step 2: Input product details and specifications
 */
function launchUploadProductInventoryModalFormLayoutShell() {
    const modalContentTargetNode = document.getElementById("auth-modal-content");
    if (!modalContentTargetNode) return;

    const userCountry = (APP_STATE && APP_STATE.currentUser && APP_STATE.currentUser.country) ? APP_STATE.currentUser.country : 'Global';
    const currencySymbol = userCountry === 'Nigeria' ? '₦' : '$';

    modalContentTargetNode.innerHTML = `
        <h3>Product Upload - Step 2 of 2</h3>
        <p style="font-size:0.8rem; color:var(--fort-gray-slate); margin-top:2px;">Products created are localized and viewable exclusively within corresponding matching legal registration domain regions [Country Scope: <strong>${userCountry}</strong>]</p>
        
        <div class="form-input-container margin-top-sm">
            <label>Product Name</label>
            <input type="text" id="newprod-name" class="form-field-control" placeholder="Enter concise commercial inventory title text">
        </div>
 
        <div class="form-input-container">
            <label>Select Logistics Catalog Classification Category:</label>
            <select id="newprod-cat" class="form-field-control">
                <option value="Electrical Appliances">Electrical Appliances</option>
                <option value="Mobile Devices & Computers">Mobile Devices & Computers</option>
                <option value="Home Furniture">Home Furniture</option>
                <option value="Fashion Clothing Apparel">Fashion Clothing Apparel</option>
                <option value="Beauty & Personal Care">Beauty & Personal Care</option>
                <option value="Sports, Fitness and Outdoors">Sports, Fitness and Outdoors</option>
                <option value="Groceries & Essentials">Groceries & Essentials</option>
                <option value="Others">Others</option>
            </select>
        </div>
        <div class="form-input-container">
            <label>Primary Short Public Marketing Overview Description (Max 100 Chars):</label>
            <input type="text" id="newprod-info" class="form-field-control" maxlength="100" placeholder="Max 100 text characters symbols structural limits constraints loops">
        </div>
        <div class="form-input-container-image">
            <label>Upload and Preview your Image</label>
            <div class="preview-box" style="min-height: 100px; display: flex; align-items: center; justify-content: center; border: 1px dashed #ccc; margin-bottom: 10px;">
                <span id="placeholderTextimg">No image selected</span>
                <img id="imagePreview" alt="Image Preview" style="max-width: 100%; max-height: 200px; display: none;">
            </div>
            <input type="file" id="imageInput" accept="image/*">
        </div>
        <br>
        <div class="form-input-container">
            <label>More Info and Specifications</label>
            <textarea id="newprod-aiinfo" class="form-field-control rounded-rect" style="height:60px;" placeholder="A more detailed explanation of product. (Optional but recommended)"></textarea>
        </div>
        <div class="form-input-container">
            <label>Unit Commercial Pricing Valuation Baseline Quote Amount Number (${currencySymbol}):</label>
            <input type="number" id="newprod-price" class="form-field-control" placeholder="Enter numeric base rate configuration">
        </div>
        
        <div class="btn-group margin-top-md">
            <button onclick="closeActiveModalDirectly('auth-modal')" class="btn-gray">Cancel Form</button>
            <button id="btn-publish-post" onclick="executePipelineCommitNewInventoryPostRecord()" class="btn-blue">Publish Active Post</button>
        </div>
    `;

    setupImagePreviewListener();
    const authModal = document.getElementById("auth-modal");
    if (authModal) authModal.classList.add("active");
}

/**
 * Handles live preview display
 */
function setupImagePreviewListener() {
    const imageInput = document.getElementById("imageInput");
    const imagePreview = document.getElementById("imagePreview");
    const placeholderText = document.getElementById("placeholderTextimg");

    if (!imageInput) return;

    imageInput.addEventListener("change", function() {
        const file = this.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                if (imagePreview) {
                    imagePreview.src = e.target.result;
                    imagePreview.style.display = "block";
                }
                if (placeholderText) {
                    placeholderText.style.display = "none";
                }
            };
            reader.readAsDataURL(file);
        } else {
            if (imagePreview) {
                imagePreview.src = "";
                imagePreview.style.display = "none";
            }
            if (placeholderText) {
                placeholderText.style.display = "block";
            }
        }
    });
}

/**
 * Final Submission: Collects variables, processes files, updates databases, and updates dashboard metrics
 */
async function executePipelineCommitNewInventoryPostRecord() {
    const publishBtn = document.getElementById("btn-publish-post");
    const nameInput = document.getElementById("newprod-name");
    const catInput = document.getElementById("newprod-cat");
    const infoInput = document.getElementById("newprod-info");
    const imageInput = document.getElementById("imageInput");
    const aiInfoInput = document.getElementById("newprod-aiinfo");
    const priceInput = document.getElementById("newprod-price");

    const name = nameInput ? nameInput.value.trim() : "";
    const cat = catInput ? catInput.value : "Others";
    const info = infoInput ? infoInput.value.trim() : "";
    const aiInfo = aiInfoInput ? aiInfoInput.value.trim() : "";
    const priceRaw = priceInput ? priceInput.value : "";

    if (!name || !info || !priceRaw || !imageInput || !imageInput.files || !imageInput.files[0]) {
        if (typeof showTopRightToast === "function") {
            showTopRightToast("All compulsory info must be imputed and select an image before publishing.", "error");
        } else {
            alert("All compulsory info must be imputed and select an image before publishing.");
        }
        return;
    }

    const db = getSupabaseClient();
    if (!db) {
        showTopRightToast("Supabase client is not ready yet.", "error");
        return;
    }

    if (typeof uploadProductImageToSupabaseStorage !== "function") {
        showTopRightToast("Product image upload helper is unavailable.", "error");
        return;
    }

    try {
        if (publishBtn) {
            publishBtn.disabled = true;
            publishBtn.innerText = "Publishing...";
        }

        const generatedPid = "p_" + Date.now();
        const ownerUid = (APP_STATE && APP_STATE.currentUser)
            ? (APP_STATE.currentUser.uid || APP_STATE.currentUser.id)
            : "user_" + Date.now();
        const ownerCountry = (APP_STATE && APP_STATE.currentUser && APP_STATE.currentUser.country)
            ? APP_STATE.currentUser.country
            : "Nigeria";

        // 1. Compress image, then upload strictly to Supabase Storage ('product-images')
        const compressedDataUrl = typeof compressImageFile === "function"
            ? await compressImageFile(imageInput.files[0])
            : null;

        const uploadSource = compressedDataUrl || imageInput.files[0];
        const imageUrl = await uploadProductImageToSupabaseStorage(uploadSource, generatedPid);

        if (!imageUrl) {
            showTopRightToast("Product image upload to Supabase Storage failed. Product was not published.", "error");
            return;
        }

        // 2. Insert record into Supabase 'products' table
        const dbProductPayload = {
            pid: generatedPid,
            owner_uid: ownerUid,
            name: name,
            category: cat,
            info: info,
            ai_info: aiInfo || "Standard platform baseline listed trading stock profile object reference specifications tracking structure model elements values data parameters.",
            price: parseFloat(priceRaw),
            image_url: imageUrl,
            country: ownerCountry,
            click_count: 0
        };

        const { data: insertedRow, error: insertError } = await db
            .from("products")
            .insert([dbProductPayload])
            .select()
            .single();

        if (insertError) {
            console.error("Failed to insert product into Supabase:", insertError.message);
            showTopRightToast("Database save failed: " + insertError.message, "error");
            return;
        }

        // 3. Normalize to client shape and update SYSTEM_DATABASE
        const finalProductInstanceObjectNode = {
            ...insertedRow,
            pid: insertedRow.pid || insertedRow.id || generatedPid,
            ownerUid: insertedRow.owner_uid || ownerUid,
            name: insertedRow.name,
            category: insertedRow.category,
            info: insertedRow.info,
            price: Number(insertedRow.price) || parseFloat(priceRaw),
            coverPhoto: insertedRow.image_url || imageUrl,
            aiInfo: insertedRow.ai_info || aiInfo,
            country: insertedRow.country || ownerCountry,
            clickCount: Number(insertedRow.click_count) || 0
        };

        if (typeof SYSTEM_DATABASE === "undefined") window.SYSTEM_DATABASE = {};
        if (!SYSTEM_DATABASE.products) SYSTEM_DATABASE.products = [];
        SYSTEM_DATABASE.products.unshift(finalProductInstanceObjectNode);

        if (typeof renderAdminDashboardMetricsCounters === "function") {
            renderAdminDashboardMetricsCounters();
        }

        if (typeof closeActiveModalDirectly === "function") {
            closeActiveModalDirectly("auth-modal");
        }

        if (typeof showTopRightToast === "function") {
            showTopRightToast("Product posted successfully!", "success");
        }

        if (typeof renderAccountInventoryLedgerManagementDashboardGrid === "function") {
            renderAccountInventoryLedgerManagementDashboardGrid();
        }

        if (typeof renderMarketplaceProductsDisplayLoop === "function") {
            renderMarketplaceProductsDisplayLoop();
        }
    } catch (err) {
        console.error("Product publishing pipeline error:", err);
        if (typeof showTopRightToast === "function") {
            showTopRightToast("An error occurred while uploading your product. Please try again.", "error");
        }
    } finally {
        if (publishBtn) {
            publishBtn.disabled = false;
            publishBtn.innerText = "Publish Active Post";
        }
    }
}

/**
 * Intelligent Cognitive AI Framework Search Integration Engine Assistant Workspace Panel Module
 */
let COGNITIVE_AI_SESSION_MOCK_STREAM_LOGS_ARRAY = [
    { source: "ai", text: "Greetings! I am the integrated Fort AI Systems Cognitive Assistant. I possess complete operational system diagnostic metrics blueprints maps details to aid your experience. Ask me anything regarding site rules, features layout systems controls parameters, or dynamic product functionalities analysis schemas profiles.", graphics: null }
];

function initializeFortAiChatWindowWorkspace() {
    refreshAiAssistantBubbleLayoutStreamScroller();
}

function routeProductContextInquiryDirectlyToAiAssistant(productIdKeyValString) {
    const matchObj = SYSTEM_DATABASE.products.find(p => p.pid === productIdKeyValString);
    if(matchObj) {
         APP_STATE.fortAiActiveTaggedProductObject = matchObj;
         COGNITIVE_AI_SESSION_MOCK_STREAM_LOGS_ARRAY.push({
              source: "user",
              text: `[System Context Bound Reference Trigger Mapping Attach Element Event]: Actively inspecting target inventory trace: "${matchObj.name}". Please outline functional specs overview mappings indices.`,
              graphics: null
         });
         
         navigateToPage('fort-ai');
         
         // Trigger automated delayed downstream intelligence mapping lookup responses structures vectors sets algorithms
         setTimeout(() => {
             COGNITIVE_AI_SESSION_MOCK_STREAM_LOGS_ARRAY.push({
                 source: "ai",
                 text: `Analyzing core technical tracking schemas variables metrics data blocks references for inventory profile item listing matching key: "${matchObj.name}". Found metadata profiles: ${matchObj.info} Additional AI Parameters Framework Blueprint Specs Mapping Log reads: ${matchObj.aiInfo}`,
                 graphics: null
             });
             refreshAiAssistantBubbleLayoutStreamScroller();
         }, 1000);
    }
}

function refreshAiAssistantBubbleLayoutStreamScroller() {
    const containerTargetNode = document.getElementById("ai-chat-bubble-scroller");
    if(!containerTargetNode) return;
    
    containerTargetNode.innerHTML = "";
    
    const tagLabelNode = document.getElementById("ai-active-product-tag");
    if(APP_STATE.fortAiActiveTaggedProductObject) {
        tagLabelNode.innerText = `🏷️ Context Anchor Active: ${APP_STATE.fortAiActiveTaggedProductObject.name}`;
        tagLabelNode.classList.remove("hidden-node");
    } else {
        tagLabelNode.classList.add("hidden-node");
    }
    
    COGNITIVE_AI_SESSION_MOCK_STREAM_LOGS_ARRAY.forEach(row => {
        const bubbleNodeElement = document.createElement("div");
        const aiFlagCondition = row.source === 'ai';
        bubbleNodeElement.className = `chat-bubble-node rounded-rect ${aiFlagCondition ? 'incoming-msg' : 'outgoing-msg'}`;
        if(aiFlagCondition) {
             bubbleNodeElement.style.backgroundColor = "#e0f2f1"; // unique assistant panel visual tracking color
        }
        
        bubbleNodeElement.innerHTML = `
            <p style="font-weight:${aiFlagCondition ? '500' : '400'};">${row.text}</p>
            <div class="msg-meta-row"><span>Fort AI Core</span></div>
        `;
        containerTargetNode.appendChild(bubbleNodeElement);
    });
    
    containerTargetNode.scrollTop = containerTargetNode.scrollHeight;
}

function submitAiQueryRequest() {
    const inputNode = document.getElementById("ai-text-input-field");
    const QueryString = inputNode.value.trim();
    if(QueryString === "") return;
    
    COGNITIVE_AI_SESSION_MOCK_STREAM_LOGS_ARRAY.push({ source: "user", text: QueryString, graphics: null });
    inputNode.value = "";
    refreshAiAssistantBubbleLayoutStreamScroller();
    
    // Cognitive execution sequence parsing rules matches patterns behaviors
    setTimeout(() => {
        let responseLineText = "I have queried the global external web references databases indices to parse your evaluation request parameters loops tracking metrics constraints, but found no direct infrastructure adjustments. Please clarify details.";
        const normalizedInput = QueryString.toLowerCase();
        
        if(normalizedInput.includes("admin") || normalizedInput.includes("password") || normalizedInput.includes("login")) {
            responseLineText = "System Operational Guide Rule Mapping Log: Global system platform management accounts operate via dial prefix selector set 'Nigeria +234' with access credentials handle matching text string 'Fort Mart'. Core parameters entries cannot be reset without validation.";
        } else if(normalizedInput.includes("shipping") || normalizedInput.includes("currency") || normalizedInput.includes("country")) {
            responseLineText = "System Architecture Framework Parameters Metric Check: Core product matching streams currency symbols outputs (₦ or $) adjust dynamically checking localized regional geo settings identifiers attributes logged when registering.";
        } else if(normalizedInput.includes("hello") || normalizedInput.includes("hi ")) {
            responseLineText = "Hello! I am standing by to process system tools troubleshooting questions, core features mapping descriptions parameters traces, or catalog asset lookup evaluations requests.";
        }
        
        COGNITIVE_AI_SESSION_MOCK_STREAM_LOGS_ARRAY.push({ source: "ai", text: responseLineText, graphics: null });
        refreshAiAssistantBubbleLayoutStreamScroller();
    }, 1200);
}

function clearAiChatHistory() {
    displayConfirmationModalOverlayAction("Are you sure you want to clear your current AI conversation session window timeline logs traces baseline elements matrices indexes?", () => {
        COGNITIVE_AI_SESSION_MOCK_STREAM_LOGS_ARRAY = [
            { source: "ai", text: "Session timeline memory traces purged successfully. Framework canvas running clean. State system standing by to parse inquiries models.", graphics: null }
        ];
        APP_STATE.fortAiActiveTaggedProductObject = null;
        refreshAiAssistantBubbleLayoutStreamScroller();
    });
}

/**
 * Profile Settings, Dynamic User Info Data Mutation & Feedback Subsystem Controllers Modules
 */
function switchSettingsSection(selectedSectionTabIdKey, triggerEvent = window.event) {
    document.querySelectorAll(".settings-tab-btn").forEach(btn => btn.classList.remove("active"));
    document.querySelectorAll(".settings-sub-panel").forEach(panel => panel.classList.add("hidden-node"));

    // Activate matching tab button (supports event call or programmatic call by key)
    const activeTabBtn =
        triggerEvent?.currentTarget ||
        document.querySelector(`.settings-tab-btn[data-section="${selectedSectionTabIdKey}"]`) ||
        document.querySelector(`.settings-tab-btn[onclick*="'${selectedSectionTabIdKey}'"]`);
    if (activeTabBtn) {
        activeTabBtn.classList.add("active");
    }

    const targetPanel = document.getElementById(`settings-node-${selectedSectionTabIdKey}`);
    if (targetPanel) {
        targetPanel.classList.remove("hidden-node");
    }

    if (selectedSectionTabIdKey === "my-products") {
        // Safe execution guard wrapper
        if (typeof renderAccountInventoryLedgerManagementDashboardGrid === "function") {
            renderAccountInventoryLedgerManagementDashboardGrid();
        }
    }

    if (selectedSectionTabIdKey === "chat-settings") {
        if (typeof hydrateChatSettingsFormFromCurrentUser === "function") {
            hydrateChatSettingsFormFromCurrentUser();
        }
    }
}

/**
 * Refreshed Account Management Fields Loader (Fetches live from Supabase)
 */
async function initializeProfileDetailsAccountManagementFieldsValues() {
    if (!APP_STATE.currentUser || !APP_STATE.currentUser.uid) return;
    
    const db = getSupabaseClient();
    if (!db) {
        console.error("Supabase client is not ready yet.");
        return;
    }

    // 1. Fetch fresh user profile data from Supabase using the active user's uid and the local 'db' client
    const { data: remoteUser, error } = await db
        .from('users')
        .select('*')
        .eq('uid', APP_STATE.currentUser.uid)
        .single();

    if (error) {
        console.error("Error fetching user profile from Supabase:", error.message);
    } else if (remoteUser) {
        // Map snake_case database columns back to your runtime APP_STATE properties
        APP_STATE.currentUser = {
            ...remoteUser,
            identityName: remoteUser.identity_name,
            accountType: remoteUser.account_type,
            dialingCode: remoteUser.dialing_code,
            identifierText: remoteUser.identifier_text,
            secretKey: remoteUser.secret_key,
            businessName: remoteUser.business_name,
            businessInfo: remoteUser.business_info
        };
    }

    const currentUser = APP_STATE.currentUser;
    const globalDefaultVectorAvatarURI = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%230288d1'><path d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z'/></svg>";
    const operationalActiveAvatarImageSrc = currentUser.avatar || globalDefaultVectorAvatarURI;

    // 2. Update avatars across the UI elements
    const profilePaneAvatarNodeFrame = document.getElementById("profile-pane-avatar-display");
    if (profilePaneAvatarNodeFrame) profilePaneAvatarNodeFrame.src = operationalActiveAvatarImageSrc;

    const navUserAvatarNodeFrame = document.getElementById("nav-user-avatar");
    if (navUserAvatarNodeFrame) navUserAvatarNodeFrame.src = operationalActiveAvatarImageSrc;

    const drawerUserAvatarNodeFrame = document.getElementById("drawer-user-avatar");
    if (drawerUserAvatarNodeFrame) drawerUserAvatarNodeFrame.src = operationalActiveAvatarImageSrc;

    // 3. Render text fields onto the Account Info settings page
    const usernameElement = document.getElementById("txt-profile-username-val");
    if (usernameElement) usernameElement.innerText = currentUser.identityName || "";

    const bizFieldsNodeWrapper = document.getElementById("business-profile-only-fields"); 
    if (bizFieldsNodeWrapper) {
        if (currentUser.accountType === 'business' || currentUser.uid === 'admin') { 
            bizFieldsNodeWrapper.classList.remove("hidden-node");
            
            const busNameElement = document.getElementById("txt-profile-busname-val");
            if (busNameElement) busNameElement.innerText = currentUser.businessName || "N/A"; 
            
            const busInfoElement = document.getElementById("txt-profile-businfo-val");
            if (busInfoElement) busInfoElement.innerText = currentUser.businessInfo || "N/A";
        } else {
            bizFieldsNodeWrapper.classList.add("hidden-node");
        }
    }
}

/**
 * Profile Edit Multi-step Wizard Management System
 * Enforces current password validation followed by a secure email OTP check before saving mutations.
 */

function openProfileEditWizard(targetFieldNameStringTokenKey) {
    const modalTargetNode = document.getElementById("auth-modal-content");
    if (!modalTargetNode) return;

    modalTargetNode.innerHTML = `
        <h3>Validate Account Ownership (Step 1 of 3)</h3>
        <div class="form-input-container margin-top-sm">
            <label>Input Current Password:</label>
            <input type="password" id="profile-reauth-key" class="form-field-control" placeholder="Enter password to verify ownership context">
            <div id="err-profile-reauth-msg" class="text-danger-alert hidden-node" style="color: red; font-size: 0.8rem; margin-top: 4px;">Incorrect Password</div>
        </div>

        <div style="margin-top: 6px; display: flex; align-items: center; gap: 6px;">
            <input type="checkbox" id="chk-signin-showpass" onchange="toggleFormPasswordFieldVisibility(this, 'profile-reauth-key')">
            <label for="chk-signin-showpass" style="font-size: 0.8rem; font-weight: 400; cursor: pointer; user-select: none;">Show Password</label>
        </div>

        <div class="text-center margin-top-xs">
            <span style="color:var(--fort-blue-light); cursor:pointer; font-size:0.9rem;" onclick="renderForgotPasswordModalWorkflow()">Forgot Password?</span>
        </div>

        <div class="btn-group margin-top-md">
            <button onclick="closeActiveModalDirectly('auth-modal')" class="btn-gray">Cancel</button>
            <button onclick="executeVerifyProfileReauthCredentialPasswordMatch('${targetFieldNameStringTokenKey}')" class="btn-blue">Verify Password</button>
        </div>
    `;
    
    // FIXED CRITICAL MISSING LINK: Added display initialization instructions
    document.getElementById("auth-modal").classList.add("active");
}

function executeVerifyProfileReauthCredentialPasswordMatch(targetFieldNameStringTokenKey) {
    const enteredPasswordValue = document.getElementById("profile-reauth-key").value;
    const errorDisplayNode = document.getElementById("err-profile-reauth-msg");
    
    errorDisplayNode.classList.add("hidden-node");
    if (enteredPasswordValue !== APP_STATE.currentUser.secretKey) {
        errorDisplayNode.innerText = "Incorrect Password";
        errorDisplayNode.classList.remove("hidden-node");
        return;
    }
    
    sendProfileEditWizardEmailJsOtpWorkflow(targetFieldNameStringTokenKey, true);
}

async function sendProfileEditWizardEmailJsOtpWorkflow(targetFieldNameStringTokenKey, isInitialLaunch = false) {
    const targetEmail = APP_STATE.currentUser.identifierText;
    const todayKeyStr = "profile_otp_limit_" + new Date().toISOString().split('T')[0] + "_" + targetEmail.toLowerCase();
    
    let dailyAttemptsCount = parseInt(localStorage.getItem(todayKeyStr) || "0", 10);
    if (dailyAttemptsCount >= 5) {
        if (!isInitialLaunch) {
            const feedbackElement = document.getElementById("err-profile-step2-feedback");
            if (feedbackElement) {
                feedbackElement.innerText = "Maximum daily limit reached. You can only send up to 5 OTPs per day.";
                feedbackElement.style.color = "red";
                feedbackElement.classList.remove("hidden-node");
            }
        } else {
            renderProfileEditWizardStepTwoLayout(targetFieldNameStringTokenKey);
            setTimeout(() => {
                const feedbackElement = document.getElementById("err-profile-step2-feedback");
                if (feedbackElement) {
                    feedbackElement.innerText = "Maximum daily limit reached. You can only send up to 5 OTPs per day.";
                    feedbackElement.style.color = "red";
                    feedbackElement.classList.remove("hidden-node");
                }
            }, 50);
        }
        return;
    }

    initiateProfileEditOtpResendCooldown(targetFieldNameStringTokenKey);
    const freshGeneratedOtpCode = Math.floor(1000 + Math.random() * 9000);
    SIGNUP_WIZARD_TEMPORARY_OBJECT.profileActiveVerificationOtp = freshGeneratedOtpCode;

    dailyAttemptsCount++;
    localStorage.setItem(todayKeyStr, dailyAttemptsCount.toString());
    if (!isInitialLaunch) {
        const feedbackElement = document.getElementById("err-profile-step2-feedback");
        if (feedbackElement) {
            feedbackElement.innerText = "Sending fresh token...";
            feedbackElement.style.color = "blue";
            feedbackElement.classList.remove("hidden-node");
        }
    }

    try {
        if (window.emailjs) {
            await window.emailjs.send(
                "service_ejag5pe", 
                "template_nzub7tk", 
                {
                    to_email: targetEmail,
                    user_name: APP_STATE.currentUser.identityName,
                    otp_code: freshGeneratedOtpCode
                }
            );
            if (isInitialLaunch) {
                renderProfileEditWizardStepTwoLayout(targetFieldNameStringTokenKey);
            } else {
                const feedbackElement = document.getElementById("err-profile-step2-feedback");
                if (feedbackElement) {
                    feedbackElement.innerText = "A new verification code has been successfully sent.";
                    feedbackElement.style.color = "green";
                    feedbackElement.classList.remove("hidden-node");
                }
            }
        } else {
            console.warn("EmailJS context missing.");
            if (isInitialLaunch) renderProfileEditWizardStepTwoLayout(targetFieldNameStringTokenKey);
        }
    } catch (sendErr) {
        console.error("EmailJS profile update error:", sendErr);
        if (isInitialLaunch) {
            renderProfileEditWizardStepTwoLayout(targetFieldNameStringTokenKey);
        } else {
            const feedbackElement = document.getElementById("err-profile-step2-feedback");
            if (feedbackElement) {
                feedbackElement.innerText = "Failed to send code. Please check your network connection.";
                feedbackElement.style.color = "red";
                feedbackElement.classList.remove("hidden-node");
            }
        }
    }
}

function initiateProfileEditOtpResendCooldown(targetFieldNameStringTokenKey) {
    if (SIGNUP_WIZARD_TEMPORARY_OBJECT.profileOtpInterval) {
        clearInterval(SIGNUP_WIZARD_TEMPORARY_OBJECT.profileOtpInterval);
    }
    SIGNUP_WIZARD_TEMPORARY_OBJECT.profileOtpSecondsLeft = 30;

    SIGNUP_WIZARD_TEMPORARY_OBJECT.profileOtpInterval = setInterval(() => {
        SIGNUP_WIZARD_TEMPORARY_OBJECT.profileOtpSecondsLeft--;
        const resendLinkNode = document.getElementById("profile-otp-resend-link");
        
        if (resendLinkNode) {
            if (SIGNUP_WIZARD_TEMPORARY_OBJECT.profileOtpSecondsLeft > 0) {
                resendLinkNode.innerText = `Resend in ${SIGNUP_WIZARD_TEMPORARY_OBJECT.profileOtpSecondsLeft}s`;
                resendLinkNode.style.opacity = "0.5";
                resendLinkNode.style.fontWeight = "400";
                resendLinkNode.style.pointerEvents = "none";
            } else {
                resendLinkNode.innerText = "Resend";
                resendLinkNode.style.opacity = "1";
                resendLinkNode.style.fontWeight = "600";
                resendLinkNode.style.pointerEvents = "auto";
                clearInterval(SIGNUP_WIZARD_TEMPORARY_OBJECT.profileOtpInterval);
                SIGNUP_WIZARD_TEMPORARY_OBJECT.profileOtpInterval = null;
            }
        } else if (SIGNUP_WIZARD_TEMPORARY_OBJECT.profileOtpSecondsLeft <= 0) {
            clearInterval(SIGNUP_WIZARD_TEMPORARY_OBJECT.profileOtpInterval);
            SIGNUP_WIZARD_TEMPORARY_OBJECT.profileOtpInterval = null;
        }
    }, 1000);
}

function handleProfileEditOtpResendClickInterception(targetFieldNameStringTokenKey) {
    if (SIGNUP_WIZARD_TEMPORARY_OBJECT.profileOtpSecondsLeft > 0) return;
    sendProfileEditWizardEmailJsOtpWorkflow(targetFieldNameStringTokenKey, false);
}

function renderProfileEditWizardStepTwoLayout(targetFieldNameStringTokenKey) {
    const modalTargetNode = document.getElementById("auth-modal-content");
    const targetEmail = APP_STATE.currentUser.identifierText;
    const secondsLeft = SIGNUP_WIZARD_TEMPORARY_OBJECT.profileOtpSecondsLeft || 0;
    const textLabel = secondsLeft > 0 ? `Resend in ${secondsLeft}s` : "Resend";
    const opacityStyle = secondsLeft > 0 ? "0.5" : "1";
    const weightStyle = secondsLeft > 0 ? "400" : "600";
    const pointerStyle = secondsLeft > 0 ? "none" : "auto";

    modalTargetNode.innerHTML = `
        <h3>Verify Security Profile Identity (Step 2 of 3)</h3>
        <p style="font-size:0.9rem; margin-top:6px; color:var(--fort-gray-slate);">
            An identity verification message code was sent to your registered profile email address: ${targetEmail}
        </p>

        <div class="form-input-container margin-top-sm">
            <label>Input 4-Digit Security OTP Token Key:</label>
            <input type="text" id="profile-otp-input" class="form-field-control" placeholder="X X X X" maxlength="4" style="text-align:center; font-size:1.25rem; letter-spacing:8px;">
            <div id="err-profile-step2-feedback" class="text-danger-alert hidden-node" style="color: red; font-size: 0.8rem; margin-top: 4px;"></div>
        </div>

        <div style="margin-top: 10px; font-size: 0.85rem;">
            <span>Didn't receive message? </span>
            <a href="javascript:void(0)" id="profile-otp-resend-link" onclick="handleProfileEditOtpResendClickInterception('${targetFieldNameStringTokenKey}')" style="color: #007bff; text-decoration:none; font-weight:${weightStyle}; opacity:${opacityStyle}; pointer-events:${pointerStyle};">${textLabel}</a>
        </div>

        <div class="btn-group margin-top-md">
            <button onclick="handleClearProfileTimersAndReturnToStepOne('${targetFieldNameStringTokenKey}')" class="btn-gray">Back</button>
            <button onclick="executeValidateProfileWizardOtpTokenKey('${targetFieldNameStringTokenKey}')" class="btn-blue">Verify Security Code</button>
        </div>
    `;
}

function handleClearProfileTimersAndReturnToStepOne(targetFieldNameStringTokenKey) {
    if (SIGNUP_WIZARD_TEMPORARY_OBJECT.profileOtpInterval) {
        clearInterval(SIGNUP_WIZARD_TEMPORARY_OBJECT.profileOtpInterval);
        SIGNUP_WIZARD_TEMPORARY_OBJECT.profileOtpInterval = null;
    }
    SIGNUP_WIZARD_TEMPORARY_OBJECT.profileOtpSecondsLeft = 0;
    openProfileEditWizard(targetFieldNameStringTokenKey);
}

function executeValidateProfileWizardOtpTokenKey(targetFieldNameStringTokenKey) {
    const inputVal = document.getElementById("profile-otp-input").value.trim();
    const feedback = document.getElementById("err-profile-step2-feedback");
    
    feedback.classList.add("hidden-node");
    feedback.style.color = "red";

    const systemExpected = String(SIGNUP_WIZARD_TEMPORARY_OBJECT.profileActiveVerificationOtp || "");
    if (!inputVal || inputVal !== systemExpected) {
        feedback.innerText = "Invalid verification token code expression entry parameter configuration.";
        feedback.classList.remove("hidden-node");
        return;
    }

    if (SIGNUP_WIZARD_TEMPORARY_OBJECT.profileOtpInterval) {
        clearInterval(SIGNUP_WIZARD_TEMPORARY_OBJECT.profileOtpInterval);
        SIGNUP_WIZARD_TEMPORARY_OBJECT.profileOtpInterval = null;
    }
    SIGNUP_WIZARD_TEMPORARY_OBJECT.profileOtpSecondsLeft = 0;

    renderProfileEditWizardStepThreeFinalModificationInputLayout(targetFieldNameStringTokenKey);
}

function renderProfileEditWizardStepThreeFinalModificationInputLayout(targetFieldNameStringTokenKey) {
    const modalTargetNode = document.getElementById("auth-modal-content");
    let inputFieldTypeLayoutPlaceholderHTML = ``;

    if (targetFieldNameStringTokenKey === 'secretKey') {
        inputFieldTypeLayoutPlaceholderHTML = `
            <div class="form-input-container margin-top-sm">
                <label>Input New Security Password Expression:</label>
                <input type="password" id="profile-new-value-1" class="form-field-control" placeholder="New structural value">
            </div>
            <div class="form-input-container">
                <label>Confirm Entry Configuration Parameters Match:</label>
                <input type="password" id="profile-new-value-2" class="form-field-control" placeholder="Retype expression code configurations">
            </div>
        `;
    } else if (targetFieldNameStringTokenKey === 'avatar') {
        inputFieldTypeLayoutPlaceholderHTML = `
            <div class="form-input-container margin-top-sm">
                <label>Upload New Profile Picture:</label>
                <div class="form-input-container-image">
                    <div class="preview-box" style="min-height: 100px; display: flex; align-items: center; justify-content: center; border: 1px dashed #ccc; margin-bottom: 10px;">
                        <span id="placeholderTextimg-profile">No image selected</span>
                        <img id="imagePreview-profile" alt="Image Preview" style="max-width: 100%; max-height: 200px; display: none;">
                    </div>
                </div>
                <input type="file" id="profile-avatar-file" class="form-field-control" accept=".png, .jpg, .jpeg" onchange="processProfileEditAvatarFileSelection()">
                <input type="hidden" id="profile-new-value-1" value="">
            </div>
        `;
    } else {
        const structuralDisplayLabelText = targetFieldNameStringTokenKey === 'identityName' ?
            'Personal Full Name Context' : 
            (targetFieldNameStringTokenKey === 'businessName' ? 'Business Trading Enterprise Title' : 'Business Strategy Description Information Portfolio Summary Statement');
        inputFieldTypeLayoutPlaceholderHTML = `
            <div class="form-input-container margin-top-sm">
                <label>Modify ${structuralDisplayLabelText}:</label>
                <input type="text" id="profile-new-value-1" class="form-field-control" value="${APP_STATE.currentUser[targetFieldNameStringTokenKey] || ''}" placeholder="Enter updated field text value mappings">
            </div>
        `;
    }

    modalTargetNode.innerHTML = `
        <h3>Commit Field Mutations (Step 3 of 3)</h3>
        <div id="profile-mutation-fields-context-node-target">
            ${inputFieldTypeLayoutPlaceholderHTML}
            <div id="err-profile-step3-feedback" class="text-danger-alert hidden-node" style="color: red; font-size: 0.8rem; margin-top: 4px;"></div>
        </div>

        <div class="btn-group margin-top-md">
            <button onclick="closeActiveModalDirectly('auth-modal')" class="btn-gray">Cancel</button>
            <button id="btn-save-profile-wizard" onclick="executeSaveProfileWizardModificationsToDatabase('${targetFieldNameStringTokenKey}')" class="btn-blue">Save Changes</button>
        </div>
    `;
}

/**
 * ------------------------------------------------------------------
 * 5. PROFILE EDIT WIZARD WORKFLOW
 * ------------------------------------------------------------------
 */
async function executeSaveProfileWizardModificationsToDatabase(targetFieldNameStringTokenKey) {
    const db = getSupabaseClient();
    const saveBtn = document.getElementById("btn-save-profile-wizard");
    const errorNode = document.getElementById("err-profile-step3-feedback");

    if (!db) {
        console.error("Supabase client is not ready yet.");
        return;
    }

    if (saveBtn && saveBtn.disabled) {
        return;
    }

    const val1 = document.getElementById("profile-new-value-1").value.trim();
    if (errorNode) errorNode.classList.add("hidden-node");

    if (!val1) {
        if (errorNode) {
            errorNode.innerText = "Field value cannot be blank.";
            errorNode.classList.remove("hidden-node");
        }
        return;
    }

    if (targetFieldNameStringTokenKey === 'secretKey') {
        const val2 = document.getElementById("profile-new-value-2").value.trim();
        if (val1 !== val2) {
            if (errorNode) {
                errorNode.innerText = "Password mismatch discovered.";
                errorNode.classList.remove("hidden-node");
            }
            return;
        }
        if (
            val1.length < 6 ||
            !/[A-Z]/.test(val1) ||
            !/[a-z]/.test(val1) ||
            !/[0-9]/.test(val1) ||
            !/[^A-Za-z0-9]/.test(val1)
        ) {
            if (errorNode) {
                errorNode.innerText = "Password must have at least one uppercase letter, one lowercase letter, one symbol, one number and be at least six characters.";
                errorNode.classList.remove("hidden-node");
            }
            return;
        }
    }

    // Lock and fade the save button immediately to prevent duplicate clicks/uploads
    const originalBtnText = saveBtn ? saveBtn.innerText : "Save Changes";
    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.classList.add("btn-faded");
        saveBtn.innerText = targetFieldNameStringTokenKey === 'avatar' ? "Uploading..." : "Saving...";
    }

    try {
        if (targetFieldNameStringTokenKey === 'avatar') {
            await updateProfileAvatar(val1);
            return;
        }

        const fieldMapping = {
            username: 'identity_name',
            identityName: 'identity_name',
            businessName: 'business_name',
            businessInfo: 'business_info',
            dialingCode: 'dialing_code',
            secretKey: 'secret_key',
            avatar: 'avatar'
        };

        const dbColumn = fieldMapping[targetFieldNameStringTokenKey] || targetFieldNameStringTokenKey;
        const updatePayload = {};
        updatePayload[dbColumn] = val1;

        const { data: updatedRecord, error: updateError } = await db
            .from('users')
            .update(updatePayload)
            .eq('uid', APP_STATE.currentUser.uid)
            .select()
            .single();

        if (updateError) {
            console.error("Error updating profile in Supabase:", updateError.message);
            if (errorNode) {
                errorNode.innerText = "Update failed: " + updateError.message;
                errorNode.classList.remove("hidden-node");
            }
            return;
        }

        const updatedClientUser = {
            ...updatedRecord,
            identityName: updatedRecord.identity_name,
            accountType: updatedRecord.account_type,
            dialingCode: updatedRecord.dialing_code,
            identifierText: updatedRecord.identifier_text,
            secretKey: updatedRecord.secret_key,
            businessName: updatedRecord.business_name,
            businessInfo: updatedRecord.business_info
        };

        APP_STATE.currentUser = updatedClientUser;

        if (targetFieldNameStringTokenKey === 'secretKey') {
            await notifyUserOfPasswordChange(
                updatedClientUser.uid || updatedClientUser.id,
                "changed via Profile Settings",
                new Date()
            );
        }

        closeActiveModalDirectly('auth-modal');
        if (typeof initializeProfileDetailsAccountManagementFieldsValues === "function") {
            initializeProfileDetailsAccountManagementFieldsValues();
        }

        showTopRightToast("Profile updated successfully", "success");
    } finally {
        const currentBtn = document.getElementById("btn-save-profile-wizard");
        if (currentBtn) {
            currentBtn.disabled = false;
            currentBtn.classList.remove("btn-faded");
            currentBtn.innerText = originalBtnText;
        }
    }
}

function processProfileEditAvatarFileSelection() {
    const fileNode = document.getElementById("profile-avatar-file");
    const placeholder = document.getElementById("placeholderTextimg-profile");
    const preview = document.getElementById("imagePreview-profile");
    const hiddenVal = document.getElementById("profile-new-value-1");

    if (fileNode && fileNode.files && fileNode.files[0]) {
        const readerInstance = new FileReader();
        readerInstance.onload = function(e) {
            if (preview) {
                preview.src = e.target.result;
                preview.style.display = "block";
            }
            if (placeholder) {
                placeholder.style.display = "none";
            }
            if (hiddenVal) {
                hiddenVal.value = e.target.result;
            }
        };
        readerInstance.readAsDataURL(fileNode.files[0]);
    } else {
        if (preview) {
            preview.src = "";
            preview.style.display = "none";
        }
        if (placeholder) {
            placeholder.style.display = "block";
        }
        if (hiddenVal) {
            hiddenVal.value = "";
        }
    }
}

/**
 * Handle new avatar image updates from profile edit wizard/settings
 */
/**
 * Handle new avatar image updates from profile edit wizard/settings,
 * uploading directly to the Supabase Storage bucket.
 */
/**
 * Helper function to upload base64, data URLs, or File objects to Supabase Storage bucket 'user-avatars'
 * Fully safe for both file:/// and https:// protocols.
 */
async function uploadAvatarToSupabaseStorage(fileOrBase64, filenamePrefix = 'avatar') {
    if (!fileOrBase64) return "";
    
    const client = getSupabaseClient();
    if (!client) {
        console.error("Supabase client could not be initialized.");
        showTopRightToast("Supabase client is not ready.", "error");
        return "";
    }

    let fileBody = fileOrBase64;

    // Convert string inputs (Base64 / Data URLs) to Blob natively (works on file:/// and https://)
    if (typeof fileOrBase64 === 'string') {
        try {
            let base64Data = fileOrBase64;
            let contentType = 'image/png';

            if (fileOrBase64.startsWith('data:')) {
                const parts = fileOrBase64.split(';');
                contentType = parts[0].replace('data:', '');
                const base64Part = parts.find(p => p.startsWith('base64,'));
                if (base64Part) {
                    base64Data = base64Part.replace('base64,', '');
                }
            }

            const byteCharacters = atob(base64Data);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
                byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            fileBody = new Blob([byteArray], { type: contentType });
        } catch (err) {
            console.error("Failed to parse base64 string:", err);
            showTopRightToast("Failed to parse image file payload.", "error");
            return "";
        }
    }
    
    const filePath = `avatars/${filenamePrefix}_${Date.now()}.png`;

    try {
        // Wrap the Supabase network call in a timeout promise (10 seconds max) 
        const uploadPromise = client.storage
            .from('user-avatars')
            .upload(filePath, fileBody, {
                contentType: 'image/png',
                upsert: true
            });

        const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error("Supabase storage upload timed out.")), 10000)
        );

        const { data: uploadData, error: uploadError } = await Promise.race([uploadPromise, timeoutPromise]);

        if (uploadError) {
            console.error("Supabase Storage Upload Error:", uploadError.message);
            // Display exact error as a toast without closing the modal
            showTopRightToast("Upload Failed: " + uploadError.message, "error");
            return "";
        }

        const { data: publicUrlData } = client.storage
            .from('user-avatars')
            .getPublicUrl(filePath);

        return publicUrlData ? publicUrlData.publicUrl : "";

    } catch (err) {
        console.error("Upload process failed or timed out:", err.message);
        showTopRightToast("Upload error: " + err.message, "error");
        return "";
    }
}

/**
 * Handle new avatar image updates from profile edit wizard/settings,
 * uploading directly to the Supabase Storage bucket without closing modals on failure.
 */
async function updateProfileAvatar(fileOrBase64) {
    if (!APP_STATE.currentUser) return;
    
    const db = getSupabaseClient();
    if (!db) {
        console.error("Supabase client is not ready yet.");
        showTopRightToast("Supabase client is not ready.", "error");
        return;
    }

    // 1. Upload image to public Supabase Storage bucket 'user-avatars'
    const publicAvatarUrl = await uploadAvatarToSupabaseStorage(fileOrBase64, APP_STATE.currentUser.uid);
    if (!publicAvatarUrl) {
        // Error toast is already triggered inside uploadAvatarToSupabaseStorage, modal remains open
        return;
    }

    // 2. Update avatar column in Supabase database table 'users'
    const { data: updatedRecord, error: updateError } = await db
        .from('users')
        .update({ avatar: publicAvatarUrl })
        .eq('uid', APP_STATE.currentUser.uid)
        .select()
        .single();

    if (updateError) {
        console.error("Error updating avatar in Supabase database:", updateError.message);
        showTopRightToast("Database Update Failed: " + updateError.message, "error");
        return;
    }

    if (updatedRecord) {
        APP_STATE.currentUser.avatar = updatedRecord.avatar;
        initializeProfileDetailsAccountManagementFieldsValues();
        showTopRightToast("Avatar successfully uploaded and updated!", "success");
        
        // Close modal only on complete success
        closeActiveModalDirectly('auth-modal');
    }
}

function ensureLeaderboardSlotState() {
    if (typeof SYSTEM_DATABASE === "undefined") {
        window.SYSTEM_DATABASE = {};
    }
    if (!Array.isArray(SYSTEM_DATABASE.pinnedLeaderboard) || SYSTEM_DATABASE.pinnedLeaderboard.length !== 20) {
        const existingPins = Array.isArray(SYSTEM_DATABASE.pinnedLeaderboard) ? SYSTEM_DATABASE.pinnedLeaderboard : [];
        SYSTEM_DATABASE.pinnedLeaderboard = Array.from({ length: 20 }, (_, i) => existingPins[i] || null);
    }
    if (!Array.isArray(SYSTEM_DATABASE.slotMetadata) || SYSTEM_DATABASE.slotMetadata.length !== 20) {
        const existingMeta = Array.isArray(SYSTEM_DATABASE.slotMetadata) ? SYSTEM_DATABASE.slotMetadata : [];
        SYSTEM_DATABASE.slotMetadata = Array.from({ length: 20 }, (_, i) => ({
            expirationTime: existingMeta[i]?.expirationTime ?? null,
            autoRenew: existingMeta[i]?.autoRenew !== undefined ? Boolean(existingMeta[i].autoRenew) : true,
            previousOwnerUid: existingMeta[i]?.previousOwnerUid ?? null
        }));
    }
}

async function loadLeaderboardFromSupabase() {
    ensureLeaderboardSlotState();
    const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
    if (!db) return;

    const { data, error } = await db
        .from("leaderboard_slots")
        .select("*")
        .order("slot_index", { ascending: true });

    if (error) {
        console.error("Error loading leaderboard slots:", error.message);
        return;
    }

    SYSTEM_DATABASE.pinnedLeaderboard = Array(20).fill(null);
    SYSTEM_DATABASE.slotMetadata = Array.from({ length: 20 }, () => ({
        expirationTime: null,
        autoRenew: true,
        previousOwnerUid: null
    }));

    (data || []).forEach(row => {
        const idx = Number(row.slot_index);
        if (Number.isInteger(idx) && idx >= 0 && idx < 20) {
            SYSTEM_DATABASE.pinnedLeaderboard[idx] = row.product_pid || null;
            SYSTEM_DATABASE.slotMetadata[idx] = {
                expirationTime: row.expiration_time ? Number(row.expiration_time) : null,
                autoRenew: row.auto_renew !== undefined ? Boolean(row.auto_renew) : true,
                previousOwnerUid: row.previous_owner_uid || null
            };
        }
    });

    if (typeof executeSystemicSubscriptionExpirationLifecycleCheck === "function") {
        executeSystemicSubscriptionExpirationLifecycleCheck();
    }
}

async function syncLeaderboardSlotToSupabase(slotIndex) {
    ensureLeaderboardSlotState();
    if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= 20) return;

    const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
    if (!db) {
        console.error("Supabase client is not ready yet.");
        return;
    }

    const productPid = SYSTEM_DATABASE.pinnedLeaderboard[slotIndex] || null;
    const meta = SYSTEM_DATABASE.slotMetadata[slotIndex];

    const { error } = await db
        .from("leaderboard_slots")
        .upsert(
            {
                slot_index: slotIndex,
                product_pid: productPid,
                expiration_time: meta.expirationTime,
                auto_renew: Boolean(meta.autoRenew),
                previous_owner_uid: meta.previousOwnerUid || null
            },
            { onConflict: "slot_index" }
        );

    if (error) {
        console.error(`Failed to sync slot #${slotIndex} to Supabase:`, error.message);
    }
}

async function executeToggleProductPinState(productIdKey) {
    ensureLeaderboardSlotState();
    const list = SYSTEM_DATABASE.pinnedLeaderboard;
    const existingIndex = list.indexOf(productIdKey);

    if (existingIndex !== -1) {
        list[existingIndex] = null;
        administrativeSaveAndRefreshDisplay(productIdKey);
        await syncLeaderboardSlotToSupabase(existingIndex);
        return;
    }

    const freeIndex = list.findIndex(pid => !pid);
    if (freeIndex === -1) {
        if (typeof showTopRightToast === "function") {
            showTopRightToast("Leaderboard has reached its maximum limit of 20 slots.", "error");
        }
        return;
    }

    list[freeIndex] = productIdKey;
    administrativeSaveAndRefreshDisplay(productIdKey);
    await syncLeaderboardSlotToSupabase(freeIndex);
}

// Cleaned pricing matrix matching exactly 20 slots from your specifications
const LEADERBOARD_SLOT_PRICES = [
    6000, 5500, 5000, 4750, 4500, 4250, 4000, 3750, 3500, 3250,
    3000, 2750, 2500, 2250, 2000, 1700, 1500, 1200, 1000, 500
];

const LEADERBOARD_PAYSTACK_PLAN_CODES = [
    "PLN_0j80to7xqksqqxx", // Plan 1
    "PLN_f75y0jhvim7a56r", // Plan 2
    "PLN_liyqjmp1qncjarn", // Plan 3
    "PLN_simekhu9m69dztb", // Plan 4
    "PLN_3c0od5kkzjo2h3s", // Plan 5
    "PLN_lj2enl3b4pgyfor", // Plan 6
    "PLN_ejw2l81gxvntprk", // Plan 7
    "PLN_1e0rb2t8gpf170y", // Plan 8
    "PLN_1pfakn5dsqsrr3h", // Plan 9
    "PLN_eclvsaz7o38ug3f", // Plan 10
    "PLN_i2xrie9zc0y1hn0", // Plan 11
    "PLN_fb9x888p2v5fo0v", // Plan 12
    "PLN_5eydk6g9n4bnfkv", // Plan 13
    "PLN_qw2g5sbfoc7vt7d", // Plan 14
    "PLN_s99g9sr1jk4eeez", // Plan 15
    "PLN_0k1n2aipe4a9bpt", // Plan 16
    "PLN_uajjx1lfqs4hrqj", // Plan 17
    "PLN_f9wcm0p5y9jzgvq", // Plan 18
    "PLN_chd5qbiut7lthpl", // Plan 19
    "PLN_fs8ribiee7klbl0"  // Plan 20
];

function formatToNaira(amount) {
    return "₦" + amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function renderAccountInventoryLedgerManagementDashboardGrid() {
    const listContainerNodeElement = document.getElementById("my-products-list-container");
    if(!listContainerNodeElement) return;
    
    listContainerNodeElement.innerHTML = "";
    if(!APP_STATE.currentUser) return;

    if (APP_STATE.currentUser.accountType !== 'business' && APP_STATE.currentUser.uid !== 'admin') {
        listContainerNodeElement.innerHTML = `
            <div class="upgrade-notice-box">
                Upgrade to business account to post, view products and also have access to pinned products.
            </div>

            <!-- Account Upgrade Action Button -->
            <div class="text-center margin-top-xs">
                <button id="btn-upgrade-to-business" class="btn-blue" onclick="initiateBusinessAccountUpgradeSequence()">
                    Upgrade Account to Business (₦2,500)
                </button>
            </div>
        `;
        return;
    }
    
    const userOwnedInventoryItemsArray = SYSTEM_DATABASE.products.filter(p => p.ownerUid === APP_STATE.currentUser.uid);
    if(userOwnedInventoryItemsArray.length === 0) {
        listContainerNodeElement.innerHTML = `<div style="padding:16px; color:var(--fort-gray-slate); font-size:0.85rem;"><p>You have no posted products.</p></div>`;
    } else {
        userOwnedInventoryItemsArray.forEach(item => {
            const itemRowRowStripContainerElementNode = document.createElement("div");
            itemRowRowStripContainerElementNode.className = "rounded-rect";
            itemRowRowStripContainerElementNode.style.cssText = "display:flex; align-items:center; justify-content:space-between; padding:12px; border:1px solid var(--fort-gray-border); margin-bottom:10px; background-color:var(--fort-white-snow);";
            
            itemRowRowStripContainerElementNode.innerHTML = `
                <div style="display:flex; align-items:center; gap:12px; flex:1;">
                    <img src="${item.coverPhoto}" style="width:40px; height:40px; object-fit:cover;" class="rounded-rect" alt="Thumb">
                    <div>
                        <h5 style="font-weight:700; color:var(--fort-blue-dark);">${item.name}</h5>
                        <span style="font-size:0.75rem; color:var(--fort-gray-slate);">Category: ${item.category} | Analytics Metrics Hits Counter Value: ${item.clickCount || 0} hits</span>
                    </div>
                </div>
                <div style="display:flex; gap:8px;">
                    <button class="btn-blue" style="padding:4px 10px; font-size:0.75rem;" onclick="launchEditProductInventoryModalFormLayoutShell('${item.pid}')">Edit Details</button>
                    <button class="btn-danger" style="padding:4px 10px; font-size:0.75rem;" onclick="executeDeletePlatformInventoryItemListingPostRecord('${item.pid}')">Delete</button>
                </div>
            `;
            listContainerNodeElement.appendChild(itemRowRowStripContainerElementNode);
        });
    }

    renderLeaderboardInterfaceSectionInSettings(listContainerNodeElement.parentNode);
}

// Global variable structure setups
if (!SYSTEM_DATABASE.pinnedLeaderboard) {
    SYSTEM_DATABASE.pinnedLeaderboard = Array(20).fill(null);
}
if (!SYSTEM_DATABASE.slotMetadata) {
    SYSTEM_DATABASE.slotMetadata = Array(20).fill(null).map(() => ({
        expirationTime: null,
        autoRenew: true,
        previousOwnerUid: null
    }));
}

function renderLeaderboardInterfaceSectionInSettings(parentElementContainer) {
    ensureLeaderboardSlotState();

    let existingSubSection = document.getElementById("settings-leaderboard-sub-container");
    if (existingSubSection) existingSubSection.remove();

    const subSectionNode = document.createElement("div");
    subSectionNode.id = "settings-leaderboard-sub-container";
    subSectionNode.className = "leaderboard-settings-section";

    subSectionNode.innerHTML = `
        <h3 style="margin-bottom: 4px; color: var(--fort-blue-dark);">🏆 Global Leaderboard Subscription Slots</h3>
        <p style="font-size: 0.8rem; color: var(--fort-gray-slate); margin-bottom: 12px;">Review positioning slots, check real-time availability states or manage active subscriptions.</p>
        <div id="settings-slots-stack-target" style="display: flex; flex-direction: column; gap: 8px;"></div>
    `;
    parentElementContainer.appendChild(subSectionNode);

    const targetStackGrid = document.getElementById("settings-slots-stack-target");
    const leaderboard = SYSTEM_DATABASE.pinnedLeaderboard;
    const metadata = SYSTEM_DATABASE.slotMetadata;
    const currentUserId = APP_STATE?.currentUser?.uid;
    const isAdmin = currentUserId === "admin";
    const now = Date.now();

    for (let idx = 0; idx < 20; idx++) {
        const productPid = leaderboard[idx];
        const linkedProduct = productPid ? SYSTEM_DATABASE.products.find(p => p.pid === productPid) : null;
        const slotMeta = metadata[idx];
        const slotPrice = LEADERBOARD_SLOT_PRICES[idx];

        let inlineColorStyle = "background: #f4f6f9; border-left: 5px solid #ccc;";
        let slotStatusLabelText = `Available Vacant Slot — ${formatToNaira(slotPrice)}`;
        let operationalActionButtonHTML = `<button class="btn-blue" style="padding: 6px 12px; font-size:0.75rem;" onclick="initiateSlotSubscriptionPurchaseSequence(${idx})">Buy Slot</button>`;

        const isExpired = Boolean(slotMeta.expirationTime && now > slotMeta.expirationTime);
        const gracePeriodEnd = slotMeta.expirationTime ? slotMeta.expirationTime + (24 * 60 * 60 * 1000) : null;
        const isInGracePeriod = Boolean(isExpired && gracePeriodEnd && now <= gracePeriodEnd);

        const isActuallyOwned = Boolean(linkedProduct || (slotMeta.expirationTime && !isExpired));
        const ownerUid = linkedProduct ? linkedProduct.ownerUid : slotMeta.previousOwnerUid;
        const isUserOwner = Boolean(ownerUid && ownerUid === currentUserId);

        if (isActuallyOwned && !isExpired) {
            const ownerAccount = SYSTEM_DATABASE.users.find(u => u.uid === ownerUid);
            const ownerDisplayName = ownerAccount ? (ownerAccount.businessName || ownerAccount.identityName) : "Unknown Vendor";

            if (isUserOwner) {
                inlineColorStyle = "background: #e3f2fd; border-left: 5px solid var(--fort-blue-primary);";
                slotStatusLabelText = slotMeta.expirationTime
                    ? `Occupied by You (Expires: ${new Date(slotMeta.expirationTime).toLocaleDateString()})`
                    : "Occupied by You";
                operationalActionButtonHTML = `
                    <div style="display:flex; gap:6px;">
                        <button class="btn-blue" style="padding: 6px 12px; font-size:0.75rem;" onclick="launchManageSlotModal(${idx})">Manage Slot</button>
                        <button class="btn-danger" style="padding: 6px 12px; font-size:0.75rem; background:crimson; color:white; border:none; border-radius:4px;" onclick="cancelActiveSlotSubscription(${idx})">Cancel</button>
                    </div>`;
            } else {
                inlineColorStyle = "background: #e0e0e0; border-left: 5px solid #9e9e9e; opacity: 0.75; color: #616161;";
                slotStatusLabelText = `Occupied by: ${ownerDisplayName} — Unavailable`;
                operationalActionButtonHTML = isAdmin
                    ? `<button class="btn-gray" style="padding: 6px 12px; font-size:0.75rem; color: red;" onclick="cancelActiveSlotSubscription(${idx})">Force Evict</button>`
                    : "";
            }
        } else if (isInGracePeriod) {
            if (isUserOwner) {
                inlineColorStyle = "background: #ffebee; border-left: 5px solid #ef5350; color: #c62828;";
                slotStatusLabelText = `Your subscription expired! 24h Grace Period Active — ${formatToNaira(slotPrice)}`;
                operationalActionButtonHTML = `<button class="btn-danger" style="background:#d32f2f; color:white; padding: 6px 12px; font-size:0.75rem;" onclick="initiateSlotSubscriptionPurchaseSequence(${idx})">Renew Now</button>`;
            } else {
                inlineColorStyle = "background: #e0e0e0; border-left: 5px solid #9e9e9e; opacity: 0.6; color: #616161;";
                slotStatusLabelText = "Unavailable (In Grace Period Renewal window)";
                operationalActionButtonHTML = "";
            }
        } else if (isExpired && !isInGracePeriod && slotMeta.previousOwnerUid) {
            const oldOwner = slotMeta.previousOwnerUid;
            leaderboard[idx] = null;
            slotMeta.previousOwnerUid = null;
            slotMeta.expirationTime = null;
            syncLeaderboardSlotToSupabase(idx);
            if (typeof sendFortMartAdminSystemNotification === "function") {
                sendFortMartAdminSystemNotification(oldOwner, "Your 24-hour grace renewal period has expired. The slot is now publicly available.");
            }
        }

        const slotCardElement = document.createElement("div");
        slotCardElement.style.cssText = `${inlineColorStyle} display: flex; justify-content: space-between; align-items: center; padding: 12px; border-radius: 6px; margin-bottom: 4px; box-sizing: border-box;`;
        slotCardElement.innerHTML = `
            <div>
                <strong style="font-size: 0.9rem;">Slot Position #${idx + 1}</strong>
                <div style="font-size: 0.78rem; margin-top: 2px;">${slotStatusLabelText} ${linkedProduct && !isExpired ? `(${linkedProduct.name})` : ""}</div>
            </div>
            <div>${operationalActionButtonHTML}</div>
        `;
        targetStackGrid.appendChild(slotCardElement);
    }
}

function initiateSlotSubscriptionPurchaseSequence(slotIndexPositionId) {
    const userProducts = SYSTEM_DATABASE.products.filter(p => p.ownerUid === APP_STATE.currentUser.uid);
    if (userProducts.length === 0) {
        showTopRightToast("Action Required: You must list at least one standard product before buying a leaderboard ranking slot.", "info");
        return;
    }

    displayConfirmationModalOverlayAction("Verify account credentials before initializing the third-party Paystack processing node interface stream:", () => {
        // Enforce absolute timeline order sequence: close verification popup modal windows fully first
        const confirmModalNode = document.getElementById("confirm-modal");
        if (confirmModalNode) confirmModalNode.classList.remove("active");
        
        // RULE: Show the user's custom modal first before taking them to the default paystack modal[cite: 1]
        setTimeout(() => {
            launchPaystackPaymentCheckoutModalView(slotIndexPositionId);
        }, 150);
    });
}

function launchPaystackPaymentCheckoutModalView(slotIndex) {
    let existingModal = document.getElementById("paystack-checkout-modal");
    if (existingModal) existingModal.remove();

    const checkoutModalContainer = document.createElement("div");
    checkoutModalContainer.id = "paystack-checkout-modal";
    // Force direct styling configurations so that it displays perfectly inline on top of screens
    checkoutModalContainer.style.cssText = "position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 9999; display: flex; align-items: center; justify-content: center;";

    const targetPrice = LEADERBOARD_SLOT_PRICES[slotIndex];
    const initialAutoRenewState = SYSTEM_DATABASE.slotMetadata[slotIndex].autoRenew;

    checkoutModalContainer.innerHTML = `
        <div class="paystack-modal-box" style="background: white; border-radius: 8px; max-width: 420px; width: 100%; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.15); border: 1px solid var(--fort-gray-border);">
            <div class="paystack-header-brand" style="background-color: #09a5db; color: white; padding: 20px; text-align: center;">
                <h3 style="margin:0; color:white;">Fort Mart Gateway</h3>
                <span style="font-size:0.75rem; opacity:0.9;">Securing payments for Fort Mart Pinned Products Slots</span>
            </div>
            <div class="paystack-body-content" style="padding: 24px;">
                <p style="font-size:0.85rem; color:var(--fort-blue-dark); margin-bottom:12px;">You are authorizing a payment subscription setup for <strong>Leaderboard Slot Position #${slotIndex + 1}</strong>.</p>
                <div class="form-input-container" style="margin-bottom:10px;">
                    <label style="display:block; font-size:0.8rem; margin-bottom:4px;">Email Address</label>
                    <input type="text" id="paystack-email-field" class="form-field-control" value="${APP_STATE.currentUser.identifierText || 'user@fortmart.com'}" disabled style="width:100%; padding:8px; box-sizing:border-box;">
                </div>
                <div class="form-input-container" style="margin-bottom:14px;">
                    <label style="display:block; font-size:0.8rem; margin-bottom:4px;">Price</label>
                    <input type="text" class="form-field-control" value="${formatToNaira(targetPrice)}" disabled style="width:100%; padding:8px; box-sizing:border-box;">
                </div>
            </div>
            <div class="paystack-footer-row" style="padding: 16px 24px; background: #f9f9f9; border-top: 1px solid #eee; display: flex; justify-content: space-between;">
                <button class="btn-gray" onclick="document.getElementById('paystack-checkout-modal').remove()">Cancel</button>
                <button class="btn-blue" style="background-color:#3bb75e; color:white; border:none; padding:8px 16px; border-radius:4px; font-weight:700;" onclick="executeActualPaystackIframePopRuntime(${slotIndex})">Proceed to Payment Method</button>
            </div>
        </div>
    `;
    document.body.appendChild(checkoutModalContainer);
}

function executeActualPaystackIframePopRuntime(slotIndex) {
    console.log("--> Starting Paystack execution for slot:", slotIndex);

    // 1. Verify Paystack script is loaded in HTML
    if (typeof PaystackPop === 'undefined') {
        showTopRightToast("Paystack SDK not loaded! Check your internet connection.", "error");
        return;
    }

    // 2. Validate email input element
    const emailField = document.getElementById("paystack-email-field");
    const userEmail = emailField ? emailField.value : null;

    if (!userEmail) {
        showTopRightToast("Please enter a valid email address before proceeding.", "info");
        return;
    }

    // 3. Safe fallback for APP_STATE user_uid
    const userUid = (typeof APP_STATE !== 'undefined' && APP_STATE.currentUser) 
        ? APP_STATE.currentUser.uid 
        : 'GUEST_USER';

    const targetPrice = LEADERBOARD_SLOT_PRICES[slotIndex];
    const autoRenewToggle = document.getElementById("paystack-autorenew-toggle");
    const isAutoRenewChecked = autoRenewToggle ? autoRenewToggle.checked : false;

    if (typeof SYSTEM_DATABASE !== 'undefined' && SYSTEM_DATABASE.slotMetadata) {
        SYSTEM_DATABASE.slotMetadata[slotIndex].autoRenew = isAutoRenewChecked;
    }

    // Close modal safely if it exists
    const modal = document.getElementById('paystack-checkout-modal');
    if (modal) modal.remove();

    // 4. Build Paystack configuration
    let paymentConfig = {
        key: 'pk_test_8e350f62114983f1cd23b0944668d435a6e74214', 
        email: userEmail,
        amount: targetPrice * 100, 
        currency: "NGN",
        ref: 'FT-LEADERBOARD-' + slotIndex + '-' + Math.floor((Math.random() * 1000000000) + 1),
        metadata: {
            slot_index: slotIndex,
            user_uid: userUid
        },
        callback: function(response) {
            console.log("Payment successful response:", response);
            processPaystackPaymentSuccess(slotIndex);
        },
        onClose: function() {
            showTopRightToast('Payment window closed by customer session.', "info");
        }
    };

    if (isAutoRenewChecked) {
        paymentConfig.plan = LEADERBOARD_PAYSTACK_PLAN_CODES[slotIndex];
    }

    console.log("--> Triggering Paystack Pop setup with config:", paymentConfig);

    try {
        let handler = PaystackPop.setup(paymentConfig);
        handler.openIframe();
    } catch (error) {
        console.error("Paystack Execution Error:", error);
        showTopRightToast("Error launching Paystack modal: " + error.message, "error");
    }
}

async function processPaystackPaymentSuccess(slotIndex) {
    ensureLeaderboardSlotState();
    const now = Date.now();
    const oneMonthDurationMs = 30 * 24 * 60 * 60 * 1000;

    SYSTEM_DATABASE.slotMetadata[slotIndex].expirationTime = now + oneMonthDurationMs;
    SYSTEM_DATABASE.slotMetadata[slotIndex].previousOwnerUid = APP_STATE.currentUser.uid;

    await syncLeaderboardSlotToSupabase(slotIndex);

    if (typeof sendFortMartAdminSystemNotification === "function") {
        sendFortMartAdminSystemNotification(
            APP_STATE.currentUser.uid,
            `Payment Successful! You have successfully acquired Leaderboard Slot Position #${slotIndex + 1}. Subscription valid for 1 month.`
        );
    }

    showTopRightToast("Transaction authenticated cleanly by Paystack! Opening product allocation tools...", "success");
    launchManageSlotModal(slotIndex);
}

function launchManageSlotModal(slotIndex) {
    ensureLeaderboardSlotState();
    let existingModal = document.getElementById("manage-slot-allocation-modal");
    if (existingModal) existingModal.remove();

    const leaderboard = SYSTEM_DATABASE.pinnedLeaderboard;
    const slotMeta = SYSTEM_DATABASE.slotMetadata[slotIndex];
    const activeProductId = leaderboard[slotIndex];

    const userOwnedProducts = SYSTEM_DATABASE.products.filter(p => p.ownerUid === APP_STATE.currentUser.uid);
    const unpinnedAvailableProducts = userOwnedProducts.filter(p => !leaderboard.includes(p.pid) || p.pid === activeProductId);

    const managementModalContainer = document.createElement("div");
    managementModalContainer.id = "manage-slot-allocation-modal";
    managementModalContainer.style.cssText = "position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 9999; display: flex; align-items: center; justify-content: center;";

    let dropdownSelectionHTML = `<option value="">-- No Product Assigned (Vacant) --</option>`;
    if (unpinnedAvailableProducts.length > 0) {
        dropdownSelectionHTML += unpinnedAvailableProducts.map(p =>
            `<option value="${p.pid}" ${p.pid === activeProductId ? "selected" : ""}>${p.name} [ID: ${p.pid}]</option>`
        ).join("");
    }

    managementModalContainer.innerHTML = `
        <div class="modal-box rounded-rect" style="padding: 24px; max-width: 450px; width: 100%; background: white; border-radius: 8px; box-shadow: 0 10px 25px rgba(0,0,0,0.15);">
            <h3>⚙️ Manage Leaderboard Slot #${slotIndex + 1}</h3>
            <p style="margin-bottom:14px; font-size:0.85rem; color:var(--fort-gray-slate);">Assign an item post entry directly to this slot, or change assignments.</p>

            <div class="form-input-container" style="margin-bottom:14px;">
                <label style="font-weight: 600; display:block; margin-bottom:4px;">Active Associated Product</label>
                <select id="slot-product-mapping-dropdown" class="form-field-control" style="width:100%; padding:8px;">
                    ${dropdownSelectionHTML}
                </select>
            </div>

            <div style="display:flex; align-items:center; gap:8px; margin-bottom:12px;">
                <input type="checkbox" id="slot-autorenew-checkbox" ${slotMeta.autoRenew ? "checked" : ""}>
                <label for="slot-autorenew-checkbox" style="font-size:0.84rem; cursor:pointer;">Enable Auto-Renew for this slot</label>
            </div>

            <div style="margin-top:8px; font-size:0.8rem; color:var(--fort-gray-slate);">
                * Note: A product can occupy exactly one slot context at any given time.
            </div>

            <div class="btn-group" style="justify-content: flex-end; margin-top:20px; display:flex; gap:10px;">
                <button class="btn-gray" onclick="document.getElementById('manage-slot-allocation-modal').remove()">Close Window</button>
                <button class="btn-blue" onclick="saveSlotAllocationSettingsMapping(${slotIndex})">Save Allocation Settings</button>
            </div>
        </div>
    `;
    document.body.appendChild(managementModalContainer);
}

async function saveSlotAllocationSettingsMapping(slotIndex) {
    ensureLeaderboardSlotState();
    const selectedProductId = document.getElementById("slot-product-mapping-dropdown").value;
    const autoRenewToggle = document.getElementById("slot-autorenew-checkbox");

    if (selectedProductId === "") {
        SYSTEM_DATABASE.pinnedLeaderboard[slotIndex] = null;
        showTopRightToast("Product unlinked successfully. Slot remains owned but is currently vacant.", "success");
    } else {
        const existingSlotIndex = SYSTEM_DATABASE.pinnedLeaderboard.indexOf(selectedProductId);
        if (existingSlotIndex !== -1 && existingSlotIndex !== slotIndex) {
            showTopRightToast("Error Constraint: This item is already pinned inside another leaderboard tracking container slot node!", "error");
            return;
        }
        SYSTEM_DATABASE.pinnedLeaderboard[slotIndex] = selectedProductId;
        showTopRightToast("Leaderboard slot mapping criteria update applied successfully!", "success");
    }

    if (autoRenewToggle) {
        SYSTEM_DATABASE.slotMetadata[slotIndex].autoRenew = Boolean(autoRenewToggle.checked);
    }

    await syncLeaderboardSlotToSupabase(slotIndex);

    const modalElement = document.getElementById("manage-slot-allocation-modal");
    if (modalElement) modalElement.remove();

    administrativeSaveAndRefreshDisplay();
    renderAccountInventoryLedgerManagementDashboardGrid();
}

function cancelActiveSlotSubscription(slotIndexPositionId) {
    ensureLeaderboardSlotState();

    displayConfirmationModalOverlayAction("Are you sure you want to cancel this slot positioning subscription setup?", async () => {
        SYSTEM_DATABASE.pinnedLeaderboard[slotIndexPositionId] = null;
        SYSTEM_DATABASE.slotMetadata[slotIndexPositionId].expirationTime = null;
        SYSTEM_DATABASE.slotMetadata[slotIndexPositionId].previousOwnerUid = null;

        await syncLeaderboardSlotToSupabase(slotIndexPositionId);

        administrativeSaveAndRefreshDisplay();
        renderAccountInventoryLedgerManagementDashboardGrid();
        showTopRightToast("Subscription terminated successfully.", "success");
    });
}

async function sendFortMartAdminSystemNotification(targetOrPayload, messageArg = "", extraOptions = {}) {
  let targetUserId;
  let title = "Fort Mart System Notice";
  let message = "";
  let level = "info";

  if (targetOrPayload && typeof targetOrPayload === "object") {
    ({
      targetUserId,
      title = "Fort Mart System Notice",
      message = "",
      level = "info"
    } = targetOrPayload);
  } else {
    targetUserId = targetOrPayload;
    message = messageArg;
    title = extraOptions.title || title;
    level = extraOptions.level || level;
  }

  targetUserId = String(targetUserId || "").trim();
  message = String(message || "").trim();
  if (!targetUserId || !message) {
    return null;
  }

  const nowIso = new Date().toISOString();
  const formattedTimestamp = new Date(nowIso).toLocaleTimeString([], {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });

  const localNotifRecord = {
    id: `notif_${Date.now()}`,
    targetUserId,
    title,
    message,
    level,
    createdAt: nowIso
  };

  if (typeof SYSTEM_DATABASE === "object" && SYSTEM_DATABASE) {
    SYSTEM_DATABASE.adminMessages = Array.isArray(SYSTEM_DATABASE.adminMessages)
      ? SYSTEM_DATABASE.adminMessages
      : [];
    SYSTEM_DATABASE.adminMessages.unshift(localNotifRecord);
  }

  const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : (window.supabaseClient || null);
  const adminUid = "admin";
  const chatId = `chat_${adminUid}_${targetUserId}`;
  const fullText = `${title}: ${message}`;

  const msgObj = {
    mid: `m_notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    senderUid: adminUid,
    text: fullText,
    createdAt: nowIso,
    timestamp: formattedTimestamp
  };

  if (typeof SYSTEM_DATABASE === "object" && SYSTEM_DATABASE) {
    SYSTEM_DATABASE.chats = Array.isArray(SYSTEM_DATABASE.chats) ? SYSTEM_DATABASE.chats : [];
    let thread = SYSTEM_DATABASE.chats.find(
      c =>
        c.chatId === chatId ||
        (Array.isArray(c.dynamicParticipants) &&
          c.dynamicParticipants.map(String).includes(adminUid) &&
          c.dynamicParticipants.map(String).includes(targetUserId))
    );

    if (!thread) {
      thread = {
        chatId,
        dynamicParticipants: [adminUid, targetUserId],
        messageLog: []
      };
      SYSTEM_DATABASE.chats.push(thread);
    }
    thread.messageLog.push(msgObj);
  }

  if (db) {
    const { error: threadError } = await db
      .from("chat_threads")
      .upsert([{
        chat_id: chatId,
        participant_a: adminUid,
        participant_b: targetUserId,
        participants: [adminUid, targetUserId],
        created_at: nowIso,
        updated_at: nowIso
      }], { onConflict: "chat_id" });

    if (threadError) {
      console.error("Failed to upsert notification chat_thread in Supabase:", threadError.message);
    }

    const { error: msgError } = await db
      .from("chat_messages")
      .insert([{
        mid: msgObj.mid,
        chat_id: chatId,
        sender_uid: adminUid,
        text: fullText,
        is_file: false,
        is_image: false,
        is_video: false,
        file_url: null,
        file_path: null,
        deleted_by: [],
        is_deleted_for_all: false,
        created_at: nowIso,
        display_timestamp: formattedTimestamp
      }]);

    if (msgError) {
      console.error("Failed to insert notification message into chat_messages:", msgError.message);
    }
  }

  if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
    syncPlatformDatabaseStateToWebStorage();
  }
  if (APP_STATE?.activeViewPage === "messages") {
    if (typeof renderUserConversationsLogRoster === "function") renderUserConversationsLogRoster();
    if (typeof refreshMessengerActiveStreamBubblesDisplayList === "function") refreshMessengerActiveStreamBubblesDisplayList();
  }

  return localNotifRecord;
}

function displayConfirmationModalOverlayAction(messageStringText, callbackFunctionReference) {
    const confirmModalNode = document.getElementById("confirm-modal");
    if (!confirmModalNode) return;

    document.getElementById("confirm-modal-text").innerHTML = `
        <p style="margin-bottom: 12px; font-weight: 500;">${messageStringText}</p>
        <div class="form-input-container" style="text-align: left; margin-top: 14px;">
            <label style="font-weight: 700; font-size: 0.85rem; color: var(--fort-blue-dark);">Confirm Security Password Phrase:</label>
            <input type="password" id="delete-verify-password" class="form-field-control" placeholder="Enter secret key to authenticate operation" style="margin-top: 6px; width: 100%; box-sizing: border-box; padding: 6px;">
            <div id="err-delete-reauth-msg" class="text-danger-alert" style="color: red; font-size: 0.8rem; margin-top: 6px; display: none;">Incorrect Authentication Key Pattern Entry</div>
        </div>
        <div style="margin-top: 6px; display: flex; align-items: center; gap: 6px;">
            <input type="checkbox" id="chk-delete-showpass" onchange="toggleFormPasswordFieldVisibility(this, 'delete-verify-password')">
            <label for="chk-delete-showpass" style="font-size: 0.8rem; font-weight: 400; cursor: pointer; user-select: none;">Show Password</label>            
        </div>
    `;

    confirmModalNode.classList.add("active");
    
    const yesButtonNode = document.getElementById("confirm-yes-btn");
    const noButtonNode = document.getElementById("confirm-no-btn");
    yesButtonNode.innerText = "Confirm Action";
    
    const cleanYesNode = yesButtonNode.cloneNode(true);
    const cleanNoNode = noButtonNode.cloneNode(true);
    yesButtonNode.parentNode.replaceChild(cleanYesNode, yesButtonNode);
    noButtonNode.parentNode.replaceChild(cleanNoNode, noButtonNode);
    
    cleanYesNode.addEventListener("click", () => {
        const enteredPassword = document.getElementById("delete-verify-password").value;
        const errNode = document.getElementById("err-delete-reauth-msg");
        
        if (enteredPassword !== APP_STATE.currentUser.secretKey) {
            errNode.style.display = "block";
            return;
        }
        
        errNode.style.display = "none";
        callbackFunctionReference();
        confirmModalNode.classList.remove("active");
    });

    cleanNoNode.addEventListener("click", () => {
        confirmModalNode.classList.remove("active");
    });
}

/**
 * Privileged Platform System Monitoring Operations Analytics Calculation Metrics Control Module Subsystem
 */
async function recalculateSystemAnalyticalMetricsSummary(selectedTimeframeContextStringValueWindowValueStringKey = "All") {
    const hoursLabelNode = document.getElementById("lbl-metric-hours");
    const topProdLabelNode = document.getElementById("lbl-metric-top-product");
    const topUserLabelNode = document.getElementById("lbl-metric-top-user");

    if (!hoursLabelNode || !topProdLabelNode || !topUserLabelNode) return;

    const timeframe = selectedTimeframeContextStringValueWindowValueStringKey || "All";
    const bounds = getTimeframeBounds(timeframe);

    // Ensure users & products are loaded if SYSTEM_DATABASE hasn't hydrated yet
    const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
    let products = Array.isArray(SYSTEM_DATABASE?.products) ? SYSTEM_DATABASE.products : [];
    let users = Array.isArray(SYSTEM_DATABASE?.users) ? SYSTEM_DATABASE.users : [];

    if (db && products.length === 0 && typeof hydrateProductsCacheFromSupabase === "function") {
        await hydrateProductsCacheFromSupabase();
        products = Array.isArray(SYSTEM_DATABASE?.products) ? SYSTEM_DATABASE.products : [];
    }

    if (db && users.length === 0 && typeof loadPlatformDatabaseStateFromWebStorage === "function") {
        await loadPlatformDatabaseStateFromWebStorage();
        users = Array.isArray(SYSTEM_DATABASE?.users) ? SYSTEM_DATABASE.users : [];
    }

    const filteredProducts = products.filter(p => p && isRowInTimeframe(p, bounds));
    const productPool = filteredProducts.length > 0 || bounds.start === -Infinity ? filteredProducts : products;

    // 1. Total clicks / engagement metric across products in timeframe
    const totalClicks = productPool.reduce((sum, p) => sum + (Number(p.clickCount ?? p.click_count ?? 0) || 0), 0);
    const activeListingsCount = productPool.length;

    // 2. Top product by clickCount
    const topProduct = [...productPool].sort(
        (a, b) => (Number(b.clickCount ?? b.click_count ?? 0) || 0) - (Number(a.clickCount ?? a.click_count ?? 0) || 0)
    )[0];

    // 3. Top user/seller by total clicks across their products (or newest/most active user)
    const clicksByOwner = new Map();
    productPool.forEach(p => {
        const ownerId = String(p.ownerUid ?? p.owner_uid ?? "");
        if (!ownerId || ownerId === "admin") return;
        const c = Number(p.clickCount ?? p.click_count ?? 0) || 0;
        clicksByOwner.set(ownerId, (clicksByOwner.get(ownerId) || 0) + c);
    });

    let topUserLabel = "No user activity recorded";
    if (clicksByOwner.size > 0) {
        const [topOwnerId, topOwnerClicks] = [...clicksByOwner.entries()].sort((a, b) => b[1] - a[1])[0];
        const matchedUser = users.find(u => String(u.uid || u.id) === topOwnerId);
        const userName = matchedUser
            ? (matchedUser.businessName || matchedUser.business_name || matchedUser.identityName || matchedUser.identity_name || topOwnerId)
            : topOwnerId;
        topUserLabel = `${userName} (${topOwnerClicks.toLocaleString()} clicks | ID: ${topOwnerId})`;
    } else if (users.length > 0) {
        const nonAdminUsers = users.filter(u => String(u.uid || u.id) !== "admin");
        const fallbackUser = nonAdminUsers[0] || users[0];
        const userName = fallbackUser.businessName || fallbackUser.business_name || fallbackUser.identityName || fallbackUser.identity_name || fallbackUser.uid;
        topUserLabel = `${userName} (ID: ${fallbackUser.uid || fallbackUser.id})`;
    }

    const scopePrefix = timeframe === "Today" || timeframe === "Yesterday" ? `${timeframe}: ` : "All Time: ";

    hoursLabelNode.innerText = `${scopePrefix}${totalClicks.toLocaleString()} Total Clicks across ${activeListingsCount.toLocaleString()} Listings`;
    topProdLabelNode.innerText = topProduct
        ? `${topProduct.name || topProduct.title || "Untitled"} (${(Number(topProduct.clickCount ?? topProduct.click_count ?? 0) || 0).toLocaleString()} clicks | ID: ${topProduct.pid || topProduct.id})`
        : "No product data available";
    topUserLabelNode.innerText = topUserLabel;
}

function executeFilteringSettingsContentPaneRowsNodesDisplay(searchQueryStringTextStringSyntaxPhrase) {
     const structuralSettingsPanelsElementsCollectionRowsArray = document.querySelectorAll(".settings-sub-panel div");
     structuralSettingsPanelsElementsCollectionRowsArray.forEach(nodeBlock => {
          if(nodeBlock.innerText.toLowerCase().includes(searchQueryStringTextStringSyntaxPhrase)) {
               nodeBlock.style.opacity = "1";
          } else {
               nodeBlock.style.opacity = "0.4"; // soft dimmer scaling to assist navigation discovery mapping indicators traces bounds
          }
     });
}

/**
 * Detailed Profile Presentation Context Overlay Summary Modal Processing Architecture Engine
 * Renders extended data layouts, business certificates, metrics parameters, and product lists for a given user profile.
 */
async function saveAdminVerificationStatusToSupabase(targetUserRecord, nextStatus) {
    const normalizedStatus = nextStatus === 'verified' ? 'verified' : 'unverified';
    const db = typeof getSupabaseClient === 'function' ? getSupabaseClient() : null;

    if (!db) {
        if (typeof showTopRightToast === 'function') {
            showTopRightToast("Supabase client is not ready yet.", "error");
        }
        return false;
    }

    const uid = targetUserRecord.uid || targetUserRecord.id;
    if (!uid) {
        if (typeof showTopRightToast === 'function') {
            showTopRightToast("Missing user UID for verification update.", "error");
        }
        return false;
    }

    const { data: updatedRow, error } = await db
        .from('users')
        .update({ verification_status: normalizedStatus })
        .eq('uid', uid)
        .select('uid, verification_status')
        .maybeSingle();

    if (error) {
        console.error("Failed to save verification_status to Supabase:", error.message);
        if (typeof showTopRightToast === 'function') {
            showTopRightToast("Failed to update verification status: " + error.message, "error");
        }
        return false;
    }

    const savedStatus = (updatedRow && updatedRow.verification_status === 'verified')
        ? 'verified'
        : normalizedStatus;

    targetUserRecord.verification_status = savedStatus;
    targetUserRecord.verificationStatus = savedStatus;

    if (Array.isArray(SYSTEM_DATABASE.users)) {
        const dbUser = SYSTEM_DATABASE.users.find(
            u => u.uid === uid || (targetUserRecord.uid && u.uid === targetUserRecord.uid)
        );
        if (dbUser) {
            dbUser.verification_status = savedStatus;
            dbUser.verificationStatus = savedStatus;
        }
    }

    if (typeof renderAdminUsersManagementList === 'function') {
        renderAdminUsersManagementList();
    }

    if (typeof showTopRightToast === 'function') {
        showTopRightToast(`Verification status saved as ${savedStatus.toUpperCase()}.`, "success");
    }

    return true;
}

async function launchDetailedUserProfileContextOverlaySummaryModal(userIdTokenKeyParameterValue, pushHistory = true) {
    const targetUserObjMatchRecord = SYSTEM_DATABASE.users.find(
        u => u.uid === userIdTokenKeyParameterValue || String(u.id) === String(userIdTokenKeyParameterValue)
    );
    if (!targetUserObjMatchRecord) return;

    const standardModalBodyElementNode = document.getElementById("product-detail-modal-body");
    if (!standardModalBodyElementNode) return;

    // 1. Dynamic Page Title Update
    const displayName = targetUserObjMatchRecord.businessName || targetUserObjMatchRecord.identityName || targetUserObjMatchRecord.username || 'User Profile';
    document.title = `${displayName} | Fort Mart`;

    // 2. Dynamic URL Update
    if (pushHistory) {
        const targetUid = targetUserObjMatchRecord.uid || targetUserObjMatchRecord.id;
        const currentParams = new URLSearchParams(window.location.search);

        if (currentParams.get('uid') !== String(targetUid)) {
            const userSlug = typeof createUserSlug === 'function'
                ? createUserSlug(displayName)
                : typeof createProductSlug === 'function'
                    ? createProductSlug(displayName)
                    : displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

            const currentUrl = new URL(window.location.href);
            currentUrl.searchParams.set('user', userSlug);
            currentUrl.searchParams.set('uid', targetUid);

            window.history.pushState({ uid: targetUid }, "", currentUrl.toString());
        }
    }

    const isAdmin = Boolean(APP_STATE.currentUser && (APP_STATE.currentUser.uid === 'admin' || APP_STATE.currentUser.id === 'admin'));

    // Fetch verification_status directly from Supabase 'users' table for admin view
    let currentGovernanceStatus = targetUserObjMatchRecord.verification_status || targetUserObjMatchRecord.verificationStatus || 'unverified';
    if (isAdmin) {
        const db = typeof getSupabaseClient === 'function' ? getSupabaseClient() : null;
        if (db) {
            let query = db.from('users').select('verification_status');
            if (targetUserObjMatchRecord.uid && targetUserObjMatchRecord.id && String(targetUserObjMatchRecord.uid) !== String(targetUserObjMatchRecord.id)) {
                query = query.or(`uid.eq.${targetUserObjMatchRecord.uid},id.eq.${targetUserObjMatchRecord.id}`);
            } else if (targetUserObjMatchRecord.uid) {
                query = query.eq('uid', targetUserObjMatchRecord.uid);
            } else {
                query = query.eq('id', targetUserObjMatchRecord.id);
            }

            const { data: remoteStatusRow, error: statusError } = await query.maybeSingle();
            if (statusError) {
                console.error("Error fetching verification_status from Supabase:", statusError.message);
            } else if (remoteStatusRow && remoteStatusRow.verification_status) {
                currentGovernanceStatus = remoteStatusRow.verification_status === 'verified' ? 'verified' : 'unverified';
                targetUserObjMatchRecord.verification_status = currentGovernanceStatus;
                targetUserObjMatchRecord.verificationStatus = currentGovernanceStatus;
            }
        }
    }

    let subAccountClassificationMetadataDetailsBlockHTML = "";
    if (targetUserObjMatchRecord.accountType === 'business' || targetUserObjMatchRecord.type === 'business' || targetUserObjMatchRecord.account_type === 'business') {
        subAccountClassificationMetadataDetailsBlockHTML = `
            <div style="background-color:var(--fort-white-snow); padding:14px; border:1px solid var(--fort-gray-border);" class="rounded-rect margin-top-xs">
                <h5 style="text-transform:uppercase; font-size:0.7rem; color:var(--fort-gray-slate); letter-spacing:0.5px;">User's Name and Info</h5>
                <p style="font-size:0.95rem; font-weight:700; color:var(--fort-blue-dark); margin-top:4px;">${targetUserObjMatchRecord.businessName || targetUserObjMatchRecord.business_name || ''}</p>
                <p style="font-size:0.88rem; color:var(--fort-blue-primary); line-height:1.4; margin-top:4px;">${targetUserObjMatchRecord.businessInfo || targetUserObjMatchRecord.business_info || ''}</p>
            </div>
        `;
    } else {
        subAccountClassificationMetadataDetailsBlockHTML = `
            <div style="background-color:var(--fort-white-snow); padding:14px; border:1px solid var(--fort-gray-border);" class="rounded-rect margin-top-xs">
                <h5 style="text-transform:uppercase; font-size:0.7rem; color:var(--fort-gray-slate); letter-spacing:0.5px;">User's Name and Info</h5>
                <p style="font-size:0.95rem; font-weight:700; color:var(--fort-blue-dark); margin-top:4px;">${targetUserObjMatchRecord.identityName || targetUserObjMatchRecord.identity_name || targetUserObjMatchRecord.username || ''}</p>
            </div>
        `;
    }

    // --- SAFE READ-ONLY INFO + VERIFICATION STATUS BOUNDARY (SUPABASE: users.verification_status) ---
    let administrativeControlsInlineHTML = "";
    if (isAdmin) {
        const currentAccountType = targetUserObjMatchRecord.accountType || targetUserObjMatchRecord.account_type || targetUserObjMatchRecord.type || 'personal';
        const registrationContactIdentifier = targetUserObjMatchRecord.identifierText || targetUserObjMatchRecord.identifier_text || 'N/A';
        const uid = targetUserObjMatchRecord.uid || targetUserObjMatchRecord.id || '';

        administrativeControlsInlineHTML = `
            <div style="margin-top:12px; margin-bottom:12px; padding:14px; background:#f7fafc; border:1px solid #cbd5e0; border-radius:8px; display:flex; flex-direction:column; gap:10px;">
                <h5 style="margin:0; text-transform:uppercase; font-size:0.75rem; color:var(--fort-gray-slate); letter-spacing:0.5px;">🛡️ Administrative Console Workspace (Read-Only Info)</h5>

                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                    <div style="flex:1; min-width:180px;">
                        <span style="font-size:0.82rem; color:var(--fort-gray-slate); font-weight:700;">Registration Contact:</span>
                        <div style="margin-top:4px; padding:8px 10px; background:#edf2f7; border-radius:6px; font-family:monospace; font-size:0.85rem; color:#2d3748;">${registrationContactIdentifier}</div>
                    </div>
                    <div style="flex:1; min-width:140px;">
                        <span style="font-size:0.82rem; color:var(--fort-gray-slate); font-weight:700;">Account Type:</span>
                        <div style="margin-top:4px; padding:8px 10px; background:#edf2f7; border-radius:6px; font-size:0.85rem; text-transform:capitalize; color:#2d3748;">${currentAccountType}</div>
                    </div>
                </div>

                <div>
                    <span style="font-size:0.82rem; color:var(--fort-gray-slate); font-weight:700;">User ID:</span>
                    <input type="text" id="UserIdAdminSeen" class="form-field-control" style="margin-top:4px;" value="${uid}" disabled>
                </div>

                <div style="font-size:0.82rem; color:var(--fort-blue-dark); margin-top:2px;">
                    Current Status Boundary: <strong id="lbl-inspector-active-status-tag" data-pending-status-value="${currentGovernanceStatus}" style="text-transform:uppercase;">${currentGovernanceStatus}</strong>
                </div>

                <div class="btn-group" style="margin-top:4px;">
                    <button type="button" id="btn-toggle-save-verification-status" class="btn-gray" style="padding:6px 12px; font-size:0.8rem;">Toggle &amp; Save Verification Status</button>
                </div>
            </div>
        `;
    }

    // --- USER'S PRODUCTS GRID VIEW LOOP LAYER ---
    let userProductsListHTML = "";
    if (targetUserObjMatchRecord.accountType === 'business' || targetUserObjMatchRecord.type === 'business' || targetUserObjMatchRecord.account_type === 'business') {
        let currencySymbol = (!APP_STATE.currentUser || APP_STATE.currentUser.country === 'Nigeria') ? '₦' : '$';
        const sellerProducts = SYSTEM_DATABASE.products.filter(
            p => p.ownerUid === targetUserObjMatchRecord.uid || p.ownerUid === targetUserObjMatchRecord.id
        );

        let productsGridItemsHTML = "";
        if (sellerProducts.length > 0) {
            sellerProducts.forEach(product => {
                const imgUrl = product.coverPhoto || "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23cbd5e0'><path d='M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z'/></svg>";
                productsGridItemsHTML += `
                    <div class="profile-product-item-row" style="display:flex; align-items:center; gap:12px; padding:8px; background:var(--fort-white-snow); border:1px solid var(--fort-gray-border); border-radius:6px; cursor:pointer; transition:background 0.2s;" onclick="closeActiveModalDirectly('product-detail-modal'); launchComprehensiveProductSpecificationsExpandedModalView('${product.pid}')" onmouseover="this.style.background='#f0f4f8'" onmouseout="this.style.background='var(--fort-white-snow)'">
                        <img src="${imgUrl}" style="width:50px; height:50px; object-fit:contain; border-radius:4px; background:#fcfcfc; border:1px solid #e2e8f0;" alt="${product.name}">
                        <div style="flex:1; min-width:0;">
                            <h4 style="margin:0; font-size:0.9rem; color:var(--fort-blue-dark); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${product.name}</h4>
                            <div style="font-size:0.85rem; font-weight:700; color:var(--fort-blue-light); margin-top:2px;">${currencySymbol}${product.price.toLocaleString()}</div>
                        </div>
                        <span style="font-size:1.1rem; color:var(--fort-gray-slate); padding-right:4px;">›</span>
                    </div>
                `;
            });
        } else {
            productsGridItemsHTML = `<p style="font-size:0.88rem; color:var(--fort-gray-slate); font-style:italic; margin:0; padding:4px;">This business user does not have any active product.</p>`;
        }

        userProductsListHTML = `
            <div class="user-products-section-block" style="margin-top:14px; margin-bottom:14px;">
                <h5 style="text-transform:uppercase; font-size:0.75rem; color:var(--fort-gray-slate); letter-spacing:0.5px; margin-bottom:8px;">Active Product Catalog Roster (${sellerProducts.length})</h5>
                <div style="display:flex; flex-direction:column; gap:8px; max-height:220px; overflow-y:auto; padding-right:4px;">
                    ${productsGridItemsHTML}
                </div>
            </div>
        `;
    }

    let userProfilePhotoSrc = targetUserObjMatchRecord.avatar || "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23a0aec0'><path d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z'/></svg>";

    standardModalBodyElementNode.innerHTML = `
        <div class="modal-expanded-header-row" style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--fort-gray-border); padding-bottom:14px;">
            <h3>User Profile Info</h3>
            <button onclick="closeProductSpecificationOverlay('product-detail-modal')" style="background:none; border:none; font-size:1.5rem; cursor:pointer;">✕</button>
        </div>

        <div class="modal-expanded-content-split-grid margin-top-md" style="display:grid; grid-template-columns: 100px 1fr; gap:20px; align-items:start;">
            <div class="profile-left-avatar-frame">
                <img src="${userProfilePhotoSrc}" class="circle-container" style="width:100px; height:100px; object-fit:cover; border:2px solid var(--fort-blue-primary);" alt="User Profile Master Photo">
            </div>

            <div class="profile-right-fields-column" style="display:flex; flex-direction:column;">
                <h2 style="color:var(--fort-blue-dark); font-weight:800; margin:0;">${targetUserObjMatchRecord.identityName || targetUserObjMatchRecord.identity_name || ''}</h2>
                <span style="font-size:0.82rem; color:var(--fort-gray-slate); margin-top:2px;">Account Class: <strong style="text-transform:uppercase;">${targetUserObjMatchRecord.accountType || targetUserObjMatchRecord.account_type || targetUserObjMatchRecord.type || 'personal'}</strong></span>
                <span style="font-size:0.82rem; color:var(--fort-gray-slate); margin-top:2px;">Operational Country/Region: <strong>${targetUserObjMatchRecord.country || 'Nigeria'}</strong></span>

                ${subAccountClassificationMetadataDetailsBlockHTML}
                ${administrativeControlsInlineHTML}
                ${userProductsListHTML}

                <div class="modal-expanded-actions-footer-row btn-group" style="margin-top:12px; padding-top:14px; border-top:1px solid #f0f0f0;">
                    <button class="btn-gray" onclick="closeActiveModalDirectly('product-detail-modal')">Close</button>
                    ${(APP_STATE.currentUser && APP_STATE.currentUser.uid !== targetUserObjMatchRecord.uid) ? `<button class="btn-blue" onclick="closeActiveModalDirectly('product-detail-modal'); initialDirectMessageCommunicationPipelineSetup('${targetUserObjMatchRecord.uid || targetUserObjMatchRecord.id}')">💬 Message Seller</button>` : ''}
                </div>
            </div>
        </div>
    `;

    if (isAdmin) {
        const toggleBtn = standardModalBodyElementNode.querySelector("#btn-toggle-save-verification-status");
        const statusTag = standardModalBodyElementNode.querySelector("#lbl-inspector-active-status-tag");

        if (toggleBtn && statusTag) {
            toggleBtn.addEventListener("click", async () => {
                toggleBtn.disabled = true;
                const currentVal = statusTag.getAttribute("data-pending-status-value") || currentGovernanceStatus;
                const nextStatus = currentVal === "verified" ? "unverified" : "verified";

                const saved = await saveAdminVerificationStatusToSupabase(targetUserObjMatchRecord, nextStatus);
                if (saved) {
                    statusTag.setAttribute("data-pending-status-value", nextStatus);
                    statusTag.textContent = nextStatus;
                }
                toggleBtn.disabled = false;
            });
        }
    }

    document.getElementById("product-detail-modal").classList.add("active");
}

/**
 * NEW: Displays the password secure logout prompt layout
 */
function openLogoutConfirmationModal() {
    const passInput = document.getElementById("logout-auth-password");
    const errNode = document.getElementById("err-logout-password");
    
    if (passInput) passInput.value = "";
    if (errNode) errNode.classList.add("hidden-node");
    
    const logoutModal = document.getElementById("logout-confirm-modal");
    if (logoutModal) logoutModal.classList.add("active");
}

/**
 * NEW: Verifies secret key credentials before clearing security cookie tokens 
 */
function executeSecureAccountLogout() {
    const errNode = document.getElementById("err-logout-password");
    const passwordInput = document.getElementById("logout-auth-password").value;
    
    errNode.classList.add("hidden-node");

    if (typeof APP_STATE === 'undefined' || !APP_STATE.currentUser) {
        // Fallback if system app state configuration drops cleanly out of loop bounds
        performGlobalSessionPurge();
        return;
    }

    // Authenticate the current context user against the stored database match record
    if (APP_STATE.currentUser.secretKey !== passwordInput) {
        errNode.innerText = "Incorrect password. Logout verification failed.";
        errNode.classList.remove("hidden-node");
        return;
    }

    // Verification successful, execute state clear
    performGlobalSessionPurge();
    changelogoutosignupviceVersafunctionTwo();
}

/**
 * NEW: Secondary clean workflow execution to clear cookies, DOM classes, and structural roots
 */
function performGlobalSessionPurge() {
    // Clear both the active device cookie trace and local storage fallback keys cleanly
    eraseSecureAuthCookie("fort_mart_logged_uid");
    localStorage.removeItem("fort_mart_cookie_fallback_uid");

    // Force application view panels directly back to the home page display layout
    document.querySelectorAll(".view-page").forEach(page => {
        page.classList.add("hidden-view");
        page.classList.remove("active-view");
    });
    
    const homePageElement = document.getElementById("page-home");
    if (homePageElement) {
        homePageElement.classList.add("active-view");
        homePageElement.classList.remove("hidden-view");
        if (typeof APP_STATE !== 'undefined') {
            APP_STATE.activeViewPage = 'home';
        }
    }

    if (typeof APP_STATE !== 'undefined') {
        APP_STATE.currentUser = null;
    }

    closeActiveModalDirectly('logout-confirm-modal');

    const adminNavItem = document.getElementById("admin-nav-item");
    const adminSuiteBtn = document.getElementById("admin-add-suite-site-btn");
    if (adminNavItem) adminNavItem.classList.add("hidden-admin-node");
    if (adminSuiteBtn) adminSuiteBtn.classList.add("hidden-node");

    const navUserAvatar = document.getElementById("nav-user-avatar");
    if (navUserAvatar) {
        navUserAvatar.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23ffffff'><path d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z'/></svg>";
    }

    if (typeof renderMarketplaceProductsDisplayLoop === 'function') {
        renderMarketplaceProductsDisplayLoop();
    }
    
    syncDrawerGuestTerminalNodeToActiveUserfunctiontwo();
    triggerAuthenticationModalSequence();
}


/**
 * Updates the user drawer terminal node values based on the active authenticated session state data
 */
function syncDrawerGuestTerminalNodeToActiveUser() {
    // Ensure there is an active logged-in user available
    if (!APP_STATE || !APP_STATE.currentUser) {
        return;
    }

    const currentAccount = APP_STATE.currentUser;
    
    // 1. Resolve DOM node elements references matching target layout criteria
    const drawerAvatarNode = document.getElementById("drawer-user-avatar-frame-node");
    
    // 2. Locate h4 label component and span label component relative to parent layout container card
    const headerCardPane = document.querySelector(".drawer-header-pane-card");
    
    if (headerCardPane) {
        const nameHeadingNode = headerCardPane.querySelector("h4");
        const statusSpanNode = headerCardPane.querySelector("span");
        
        // Update user identity display text label strings context definitions
        if (nameHeadingNode) {
            nameHeadingNode.innerText = currentAccount.identityName; // Changes "Guest Terminal Node" to actual name
        }
        
        if (statusSpanNode) {
            statusSpanNode.innerText = "Logged In Active"; // Changes status
            // Optional: add active system theme layout modification class styles here
            statusSpanNode.style.color = "#48bb78"; // Light green indicating active online node state tracking
        }
    }

    // 3. Update profile avatar display image resource mapping strings fallback paths
    if (drawerAvatarNode) {
        drawerAvatarNode.src = currentAccount.avatar || 
        "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23ffffff'><path d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z'/></svg>";
    }
}

function changelogoutosignupviceVersa() {
    // 2. Locate h4 label component and span label component relative to parent layout container card
    const statusSpanNodetwo = document.getElementById("changeable-logout-btn");
    
    if (statusSpanNodetwo) {
        statusSpanNodetwo.innerText = "Logout"; // Changes status
        statusSpanNodetwo.className = "btn-danger"; // Red indicating Logout
    }   
}

function doubleButtonFunction() {
    if(!APP_STATE.currentUser) {
        triggerAuthenticationModalSequence();
        return;
    }
    
    openLogoutConfirmationModal();
}

function changelogoutosignupviceVersafunctionTwo() {
    // 2. Locate h4 label component and span label component relative to parent layout container card
    const statusSpanNodetwo = document.getElementById("changeable-logout-btn");
    
    if (statusSpanNodetwo) {
        statusSpanNodetwo.innerText = "Sign in"; // Changes status
        statusSpanNodetwo.className = "btn-blue"; // Blue indicating sign in
    }   
}

function syncDrawerGuestTerminalNodeToActiveUserfunctiontwo() {
    
    // 1. Resolve DOM node elements references matching target layout criteria
    const drawerAvatarNode = document.getElementById("drawer-user-avatar-frame-node");
    
    // 2. Locate h4 label component and span label component relative to parent layout container card
    const headerCardPane = document.querySelector(".drawer-header-pane-card");
    
    if (headerCardPane) {
        const nameHeadingNode = headerCardPane.querySelector("h4");
        const statusSpanNode = headerCardPane.querySelector("span");
        
        // Update user identity display text label strings context definitions
        if (nameHeadingNode) {
            nameHeadingNode.innerText = "Guest Terminal Node"; // Changes "Guest Terminal Node" to actual name
        }
        
        if (statusSpanNode) {
            statusSpanNode.innerText = "Logged Out (Guest)"; // Changes status
            // Optional: add active system theme layout modification class styles here
            statusSpanNode.className = "profile-mode-tag-label personal" // Light green indicating active online node state tracking
            statusSpanNode.style.color = "#4a5568"
        }
    }

    // 3. Update profile avatar display image resource mapping strings fallback paths
    if (drawerAvatarNode) {
        drawerAvatarNode.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23ffffff'><path d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z'/></svg>";
    }
}

/**
 * Fort Mart Preloader and Progress Meter Controller Hook
 */
document.addEventListener("DOMContentLoaded", () => {
    const preloader = document.getElementById("preloader-container");
    const progressBar = document.getElementById("preloader-progress-bar");
    const progressText = document.getElementById("preloader-percentage-text");

    if (!preloader || !progressBar) return;

    let progress = 0;
    const duration = 3000; // Total loading screen time (3 seconds)
    const intervalTime = 30; // Update step resolution in milliseconds
    const step = (intervalTime / duration) * 100;

    const progressInterval = setInterval(() => {
        progress += step;

        if (progress >= 100) {
            progress = 100;
            clearInterval(progressInterval);
            
            // Turn completely solid blue in its final stage
            progressBar.classList.add("fully-complete");
            progressBar.style.width = "100%";
            progressText.innerText = "Ready!";

            // Smoothly remove preloader after reaching full status
            setTimeout(() => {
                preloader.classList.add("fade-out");
                
                // Let other state machine rendering scripts safely execute after opening
                if (typeof initApplicationState === 'function') {
                    initApplicationState();
                }
            }, 400); // Tiny delay to let the user see the 100% complete state
        } else {
            progressBar.style.width = `${progress}%`;
            progressText.innerText = `Loading ${Math.floor(progress)}%`;

            // Change to complete blue within the last 1-2 seconds of loading 
            if (progress >= 66) { 
                progressBar.classList.add("fully-complete");
            }
        }
    }, intervalTime);
});

function executeSystemicSubscriptionExpirationLifecycleCheck() {
    // Safety Guard: Force arrays to exist natively if WebStorage didn't have them yet
    if (!SYSTEM_DATABASE.pinnedLeaderboard) {
        SYSTEM_DATABASE.pinnedLeaderboard = Array(20).fill(null);
    }
    if (!SYSTEM_DATABASE.slotMetadata) {
        SYSTEM_DATABASE.slotMetadata = Array(20).fill(null).map(() => ({
            expirationTime: null,
            autoRenew: true,
            previousOwnerUid: null
        }));
    }

    const now = Date.now();
    const leaderboard = SYSTEM_DATABASE.pinnedLeaderboard;
    const metadata = SYSTEM_DATABASE.slotMetadata;
    const oneMonthDurationMs = 30 * 24 * 60 * 60 * 1000;

    for (let idx = 0; idx < 20; idx++) {
        const slotMeta = metadata[idx];
        if (!slotMeta || !slotMeta.expirationTime) continue;

        if (now > slotMeta.expirationTime) {
            const ownerUid = slotMeta.previousOwnerUid;

            if (slotMeta.autoRenew) {
                slotMeta.expirationTime = now + oneMonthDurationMs;
                sendFortMartAdminSystemNotification(
                    ownerUid, 
                    `Auto-Renew Successful! Your subscription for Leaderboard Slot Position #${idx + 1} has been automatically extended for 1 month.`
                );
            } else {
                const gracePeriodEnd = slotMeta.expirationTime + (24 * 60 * 60 * 1000);

                if (leaderboard[idx] !== null) {
                    leaderboard[idx] = null; 
                    sendFortMartAdminSystemNotification(
                        ownerUid, 
                        `Your slot ownership period has expired! Please renew within 24 hours or the slot will become available for other users to purchase.`
                    );
                }

                if (now > gracePeriodEnd) {
                    slotMeta.previousOwnerUid = null;
                    slotMeta.expirationTime = null;
                    sendFortMartAdminSystemNotification(ownerUid, `Your 24-hour grace renewal period has lapsed. Slot Position #${idx + 1} is now public.`);
                }
            }
        }
    }
}

/**
 * Step 1: Launches password confirmation field layout tracking validation checks
 */
function launchEditProductInventoryModalFormLayoutShell(targetProductIdKeyValueString) {
    const targetProduct = SYSTEM_DATABASE.products.find(p => p.pid === targetProductIdKeyValueString);
    if (!targetProduct) {
        showTopRightToast("Product record could not be found.", "error");
        return;
    }

    const modalContentTargetNode = document.getElementById("auth-modal-content");
    modalContentTargetNode.innerHTML = `
        <h3>Enter Current Password (Step 1 of 2)</h3>

        <div class="form-input-container margin-top-sm">
            <label>Active Password:</label>
            <input type="password" id="edit-verify-password" class="form-field-control" placeholder="Enter password to verify ownership context">
            
            <div id="err-edit-reauth-msg" class="text-danger-alert hidden-node">Incorrect Password</div>
        </div>

        <div style="margin-top: 6px; display: flex; align-items: center; gap: 6px;">
            <input type="checkbox" id="chk-edit-showpass" onchange="toggleFormPasswordFieldVisibility(this, 'edit-verify-password')">
            <label for="chk-edit-showpass" style="font-size: 0.8rem; font-weight: 400; cursor: pointer; user-select: none;">Show Password</label>            
        </div>

        <div class="text-center margin-top-xs">
            <span style="color:var(--fort-blue-light); cursor:pointer; font-size:0.9rem;" onclick="renderForgotPasswordModalWorkflow()">Forgot Password?</span>
        </div>
        <br>
        
        <div class="btn-group">
            <button onclick="closeActiveModalDirectly('auth-modal')" class="btn-gray">Cancel</button> 
            <button onclick="verifyEditPasswordAndProceed('${targetProductIdKeyValueString}')" class="btn-blue">Verify Password Phrase</button>
        </div>
    `;
    document.getElementById("auth-modal").classList.add("active");
}

function verifyEditPasswordAndProceed(targetProductIdKeyValueString) {
    const enteredPassword = document.getElementById("edit-verify-password").value;
    const errNode = document.getElementById("err-edit-reauth-msg");
    
    errNode.classList.add("hidden-node");
    
    if (enteredPassword !== APP_STATE.currentUser.secretKey) {
        errNode.innerText = "Incorrect Password"; 
        errNode.classList.remove("hidden-node"); 
        return;
    }
    
    renderActualEditProductForm(targetProductIdKeyValueString);
}

function renderActualEditProductForm(targetProductIdKeyValueString) {
    const targetProduct = SYSTEM_DATABASE.products.find(p => p.pid === targetProductIdKeyValueString);
    if (!targetProduct) return;

    const modalContentTargetNode = document.getElementById("auth-modal-content");
    modalContentTargetNode.innerHTML = `
        <h3>Edit Product Details (Step 2 of 2)</h3>
        <p style="font-size:0.8rem; color:var(--fort-gray-slate); margin-top:2px;">Updating information for your listed commercial asset.</p>
        
        <div class="form-input-container margin-top-sm">
            <label>Product Name</label>
            <input type="text" id="editprod-name" class="form-field-control" placeholder="Enter concise commercial inventory title text" value="${targetProduct.name}">
        </div>
        
        <div class="form-input-container">
            <label>Select Logistics Catalog Classification Category:</label>
            <select id="editprod-cat" class="form-field-control">
                <option value="Electrical Appliances" ${targetProduct.category === 'Electrical Appliances' ? 'selected' : ''}>Electrical Appliances</option>
                <option value="Mobile Devices & Computers" ${targetProduct.category === 'Mobile Devices & Computers' ? 'selected' : ''}>Mobile Devices & Computers</option>
                <option value="Home Furniture" ${targetProduct.category === 'Home Furniture' ? 'selected' : ''}>Home Furniture</option>
                <option value="Fashion Clothing Apparel" ${targetProduct.category === 'Fashion Clothing Apparel' ? 'selected' : ''}>Fashion Clothing Apparel</option>
                <option value="Beauty & Personal Care" ${targetProduct.category === 'Beauty & Personal Care' ? 'selected' : ''}>Beauty & Personal Care</option>
                <option value="Sports, Fitness and Outdoors" ${targetProduct.category === 'Sports, Fitness and Outdoors' ? 'selected' : ''}>Sports, Fitness and Outdoors</option>
                <option value="Groceries & Essentials" ${targetProduct.category === 'Groceries & Essentials' ? 'selected' : ''}>Groceries & Essentials</option>
                <option value="Others" ${targetProduct.category === 'Others' ? 'selected' : ''}>Others</option>
            </select>
        </div>
        
        <div class="form-input-container">
            <label>Primary Short Public Marketing Overview Description (Max 100 Chars):</label>
            <input type="text" id="editprod-info" class="form-field-control" maxlength="100" placeholder="Max 100 text characters" value="${targetProduct.info}">
        </div>
        
        <div class="form-input-container-image">
            <label>Update Product Image</label>
            <div class="preview-box" style="min-height: 100px; display: flex; align-items: center; justify-content: center; border: 1px dashed #ccc; margin-bottom: 10px;">
                <span id="placeholderTextimg" style="display: none;">No image selected</span>
                <img id="imagePreview" src="${targetProduct.coverPhoto}" alt="Image Preview" style="max-width: 100%; max-height: 200px; display: block;">
            </div>
            <input type="file" id="imageInput" accept="image/*">
        </div>
        <br>
        
        <div class="form-input-container">
            <label>More Info and Specifications</label>
            <textarea id="editprod-aiinfo" class="form-field-control rounded-rect" style="height:60px;" placeholder="A more detailed explanation of product.">${targetProduct.aiInfo}</textarea>
        </div>
        
        <div class="form-input-container">
            <label>Unit Commercial Pricing Valuation Baseline Quote Amount Number (${APP_STATE.currentUser.country === 'Nigeria' ? '₦' : '$'}):</label>
            <input type="number" id="editprod-price" class="form-field-control" placeholder="Enter numeric base rate" value="${targetProduct.price}">
        </div>
        
        <div class="btn-group margin-top-md">
            <button onclick="closeActiveModalDirectly('auth-modal')" class="btn-gray">Cancel Changes</button>
            <button onclick="executePipelineCommitUpdatedInventoryPostRecord('${targetProduct.pid}')" class="btn-blue">Save Changes</button>
        </div>
    `;
    setupImagePreviewListener();
}

function extractProductStoragePath(publicUrl) {
    if (!publicUrl || typeof publicUrl !== "string") return null;
    const marker = "/object/public/product-images/";
    const idx = publicUrl.indexOf(marker);
    if (idx === -1) return null;
    return decodeURIComponent(publicUrl.slice(idx + marker.length).split("?")[0]);
}

async function executePipelineCommitUpdatedInventoryPostRecord(targetProductIdKeyValueString) {
    const nameInput = document.getElementById("editprod-name");
    const catInput = document.getElementById("editprod-cat");
    const infoInput = document.getElementById("editprod-info");
    const imageInput = document.getElementById("imageInput");
    const imagePreview = document.getElementById("imagePreview");
    const aiInfoInput = document.getElementById("editprod-aiinfo");
    const priceInput = document.getElementById("editprod-price");
    const saveBtn = document.querySelector("#auth-modal-content button.btn-blue");

    const name = nameInput ? nameInput.value.trim() : "";
    const cat = catInput ? catInput.value : "Others";
    const info = infoInput ? infoInput.value.trim() : "";
    const aiInfo = aiInfoInput ? aiInfoInput.value.trim() : "";
    const priceRaw = priceInput ? priceInput.value : "";
    const existingSrc = imagePreview ? imagePreview.src : "";

    if (!name || !info || !priceRaw || !existingSrc) {
        if (typeof showTopRightToast === "function") {
            showTopRightToast("All compulsory info must be imputed.", "info");
        } else {
            alert("All compulsory info must be imputed.");
        }
        return;
    }

    const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
    if (!db) {
        if (typeof showTopRightToast === "function") {
            showTopRightToast("Supabase client is not ready yet.", "error");
        }
        return;
    }

    if (typeof SYSTEM_DATABASE === "undefined") window.SYSTEM_DATABASE = {};
    if (!Array.isArray(SYSTEM_DATABASE.products)) SYSTEM_DATABASE.products = [];

    const productStructuralIndexMatchId = SYSTEM_DATABASE.products.findIndex(
        p => p.pid === targetProductIdKeyValueString || String(p.id) === String(targetProductIdKeyValueString)
    );
    const existingProduct = productStructuralIndexMatchId !== -1
        ? SYSTEM_DATABASE.products[productStructuralIndexMatchId]
        : null;
    const previousImageUrl = (existingProduct && (existingProduct.coverPhoto || existingProduct.image_url)) || existingSrc;

    try {
        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.innerText = "Saving...";
        }

        let finalImageUrl = existingSrc;
        let uploadedNewImage = false;

        // Upload new image strictly to Supabase Storage; do not fall back to base64 data URLs
        if (imageInput && imageInput.files && imageInput.files[0]) {
            const compressedDataUrl = typeof compressImageFile === "function"
                ? await compressImageFile(imageInput.files[0])
                : null;

            if (!compressedDataUrl || typeof uploadProductImageToSupabaseStorage !== "function") {
                if (typeof showTopRightToast === "function") {
                    showTopRightToast("Image upload helper is unavailable.", "error");
                }
                return;
            }

            const uploadKey = (existingProduct && (existingProduct.pid || existingProduct.id)) || targetProductIdKeyValueString;
            const uploadedUrl = await uploadProductImageToSupabaseStorage(compressedDataUrl, uploadKey);

            if (!uploadedUrl) {
                if (typeof showTopRightToast === "function") {
                    showTopRightToast("Product image upload to Supabase Storage failed. Changes were not saved.", "error");
                }
                return;
            }

            finalImageUrl = uploadedUrl;
            uploadedNewImage = true;
        }

        const resolvedAiInfo = aiInfo || "Standard platform baseline listed trading stock profile object reference specifications tracking structure model elements values data parameters.";
        const numericPrice = parseFloat(priceRaw);

        const updatePayload = {
            name: name,
            category: cat,
            info: info,
            ai_info: resolvedAiInfo,
            price: numericPrice,
            image_url: finalImageUrl
        };

        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        const filters = [];

        if (uuidRegex.test(String(targetProductIdKeyValueString))) {
            filters.push(`id.eq.${targetProductIdKeyValueString}`);
        }
        if (existingProduct && existingProduct.id && uuidRegex.test(String(existingProduct.id))) {
            filters.push(`id.eq.${existingProduct.id}`);
        }
        filters.push(`pid.eq.${targetProductIdKeyValueString}`);

        const { data: updatedRow, error: updateError } = await db
            .from("products")
            .update(updatePayload)
            .or(filters.join(","))
            .select()
            .single();

        if (updateError) {
            console.error("Failed to update product in Supabase:", updateError.message);
            if (typeof showTopRightToast === "function") {
                showTopRightToast("Update failed: " + updateError.message, "error");
            }
            return;
        }

        // Clean up previous Supabase Storage object if a new image replaced it
        if (uploadedNewImage && previousImageUrl && previousImageUrl !== finalImageUrl) {
            const oldStoragePath = extractProductStoragePath(previousImageUrl);
            if (oldStoragePath) {
                const { error: removeError } = await db.storage
                    .from("product-images")
                    .remove([oldStoragePath]);
                if (removeError) {
                    console.warn("Could not remove old product image:", removeError.message);
                }
            }
        }

        const normalizedUpdatedProduct = {
            ...(existingProduct || {}),
            ...(updatedRow || {}),
            pid: (updatedRow && (updatedRow.pid || updatedRow.id)) || (existingProduct && existingProduct.pid) || targetProductIdKeyValueString,
            ownerUid: (updatedRow && (updatedRow.owner_uid || updatedRow.ownerUid)) || (existingProduct && existingProduct.ownerUid),
            name: (updatedRow && updatedRow.name) || name,
            category: (updatedRow && updatedRow.category) || cat,
            info: (updatedRow && updatedRow.info) || info,
            price: updatedRow && updatedRow.price !== undefined ? Number(updatedRow.price) : numericPrice,
            coverPhoto: (updatedRow && updatedRow.image_url) || finalImageUrl,
            aiInfo: (updatedRow && updatedRow.ai_info) || resolvedAiInfo,
            country: (updatedRow && updatedRow.country) || (existingProduct && existingProduct.country)
        };

        if (productStructuralIndexMatchId !== -1) {
            SYSTEM_DATABASE.products[productStructuralIndexMatchId] = normalizedUpdatedProduct;
        } else {
            SYSTEM_DATABASE.products.unshift(normalizedUpdatedProduct);
        }

        if (typeof closeActiveModalDirectly === "function") {
            closeActiveModalDirectly("auth-modal");
        }
        if (typeof showTopRightToast === "function") {
            showTopRightToast("Product Details Updated Successfully", "success");
        }
        if (typeof renderAccountInventoryLedgerManagementDashboardGrid === "function") {
            renderAccountInventoryLedgerManagementDashboardGrid();
        }
        if (typeof renderMarketplaceProductsDisplayLoop === "function") {
            renderMarketplaceProductsDisplayLoop();
        }
        if (typeof renderAdminDashboardMetricsCounters === "function") {
            renderAdminDashboardMetricsCounters();
        }
    } catch (err) {
        console.error("Product update pipeline error:", err);
        if (typeof showTopRightToast === "function") {
            showTopRightToast("An error occurred while updating product details.", "error");
        }
    } finally {
        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.innerText = "Save Changes";
        }
    }
}

function executeDeletePlatformInventoryItemListingPostRecord(targetProductIdKeyValueString) {
    const confirmationPromptMessage = "Are you sure you want to delete this product?";

    displayConfirmationModalOverlayAction(confirmationPromptMessage, async () => {
        if (!Array.isArray(SYSTEM_DATABASE.products)) {
            SYSTEM_DATABASE.products = [];
        }

        const structuralIndexMatchPointerId = SYSTEM_DATABASE.products.findIndex(
            p => p && (p.pid === targetProductIdKeyValueString || String(p.id) === String(targetProductIdKeyValueString))
        );

        if (structuralIndexMatchPointerId === -1) {
            showTopRightToast("Error: Target product identifier mapping reference could not be found.", "error");
            return;
        }

        const targetProduct = SYSTEM_DATABASE.products[structuralIndexMatchPointerId];
        const previousProducts = [...SYSTEM_DATABASE.products];
        const previousLeaderboard = Array.isArray(SYSTEM_DATABASE.pinnedLeaderboard)
            ? [...SYSTEM_DATABASE.pinnedLeaderboard]
            : [];
        const previousAdminSlot = SYSTEM_DATABASE.adminSlot;

        // 1. Optimistically remove from local memory
        SYSTEM_DATABASE.products.splice(structuralIndexMatchPointerId, 1);

        const removedPid = targetProduct.pid || targetProductIdKeyValueString;
        if (Array.isArray(SYSTEM_DATABASE.pinnedLeaderboard)) {
            SYSTEM_DATABASE.pinnedLeaderboard = SYSTEM_DATABASE.pinnedLeaderboard.map(
                pid => (pid === removedPid || pid === targetProductIdKeyValueString ? null : pid)
            );
        }
        if (SYSTEM_DATABASE.adminSlot === removedPid || SYSTEM_DATABASE.adminSlot === targetProductIdKeyValueString) {
            SYSTEM_DATABASE.adminSlot = null;
        }

        // 2. Delete from Supabase if client is available
        const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
        if (db) {
            const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            const filters = [`pid.eq.${removedPid}`];

            if (targetProductIdKeyValueString !== removedPid) {
                filters.push(`pid.eq.${targetProductIdKeyValueString}`);
            }
            if (targetProduct.id && uuidRegex.test(String(targetProduct.id))) {
                filters.push(`id.eq.${targetProduct.id}`);
            } else if (uuidRegex.test(String(targetProductIdKeyValueString))) {
                filters.push(`id.eq.${targetProductIdKeyValueString}`);
            }

            const { error: deleteError } = await db
                .from("products")
                .delete()
                .or(filters.join(","));

            if (deleteError) {
                console.error("Failed to delete product from Supabase:", deleteError.message);
                SYSTEM_DATABASE.products = previousProducts;
                SYSTEM_DATABASE.pinnedLeaderboard = previousLeaderboard;
                SYSTEM_DATABASE.adminSlot = previousAdminSlot;
                showTopRightToast("Database delete failed: " + deleteError.message, "error");
                return;
            }

            // 2b. Remove associated image file from 'product-images' storage bucket
            if (typeof deleteProductImageFromSupabaseStorage === "function") {
                await deleteProductImageFromSupabaseStorage(db, targetProduct);
            }
        }

        // 3. Sync storage, counters, and UI views
        if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
            syncPlatformDatabaseStateToWebStorage();
        }
        if (typeof renderAccountInventoryLedgerManagementDashboardGrid === "function") {
            renderAccountInventoryLedgerManagementDashboardGrid();
        }
        if (typeof renderMarketplaceProductsDisplayLoop === "function") {
            renderMarketplaceProductsDisplayLoop();
        }
        if (typeof renderAdminDashboardMetricsCounters === "function") {
            renderAdminDashboardMetricsCounters();
        }

        showTopRightToast("Product successfully purged from system inventory storage registers.", "success");
    });
}

async function deleteProductRecord(productIdTokenKey) {
    if (!productIdTokenKey) return false;

    if (typeof SYSTEM_DATABASE === "undefined") {
        window.SYSTEM_DATABASE = { products: [] };
    }
    if (!Array.isArray(SYSTEM_DATABASE.products)) {
        SYSTEM_DATABASE.products = [];
    }

    // Locate target product in local state before removing
    const existingProduct = SYSTEM_DATABASE.products.find(
        p => p && (p.pid === productIdTokenKey || String(p.id) === String(productIdTokenKey))
    );

    const previousProducts = [...SYSTEM_DATABASE.products];

    // 1. Remove immediately from local in-memory list
    SYSTEM_DATABASE.products = SYSTEM_DATABASE.products.filter(
        p => p && p.pid !== productIdTokenKey && String(p.id) !== String(productIdTokenKey)
    );

    if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
        syncPlatformDatabaseStateToWebStorage();
    }

    const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
    if (db) {
        try {
            const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            const targetPid = existingProduct && existingProduct.pid ? existingProduct.pid : productIdTokenKey;
            const targetUuid =
                existingProduct && existingProduct.id && uuidRegex.test(String(existingProduct.id))
                    ? existingProduct.id
                    : uuidRegex.test(String(productIdTokenKey))
                      ? productIdTokenKey
                      : null;

            let query = db.from("products").delete();

            if (existingProduct && existingProduct.pid) {
                query = query.eq("pid", targetPid);
            } else if (targetUuid) {
                query = query.eq("id", targetUuid);
            } else {
                query = query.eq("pid", targetPid);
            }

            const { error } = await query;

            if (error) {
                console.error("Failed to delete product from Supabase:", error.message);
                // Roll back local state if remote delete failed
                SYSTEM_DATABASE.products = previousProducts;
                if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
                    syncPlatformDatabaseStateToWebStorage();
                }
                return false;
            }

            if (existingProduct && typeof deleteProductImageFromSupabaseStorage === "function") {
                await deleteProductImageFromSupabaseStorage(db, existingProduct);
            }
        } catch (err) {
            console.error("Error deleting product:", err.message);
            SYSTEM_DATABASE.products = previousProducts;
            if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
                syncPlatformDatabaseStateToWebStorage();
            }
            return false;
        }
    }

    // 2. Refresh active UI displays if present
    if (typeof renderMarketplaceProductsDisplayLoop === "function") {
        renderMarketplaceProductsDisplayLoop();
    }
    if (typeof renderAccountInventoryLedgerManagementDashboardGrid === "function") {
        renderAccountInventoryLedgerManagementDashboardGrid();
    }

    return true;
}

async function handleDeleteProductClick(productIdTokenKey, productTitle = "this product") {
    const confirmed = window.confirm(`Delete "${productTitle}"? This action cannot be undone.`);
    if (!confirmed) return;

    const deleted = await deleteProductRecord(productIdTokenKey);
    if (!deleted) {
        alert("Could not delete the product. Check your connection or permissions and try again.");
    }
}

/**
 * Displays a custom animated toast notification from top-right.
 * @param {string} message - Text content of the alert.
 * @param {'success'|'error'|'info'} type - Theme flavor (default: 'success').
 * @param {number} durationMs - Display duration before sliding out (default: 3500ms).
 */
function showTopRightToast(message, type = 'success', durationMs = 3500) {
    // 1. Ensure the global container exists on the DOM
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }

    // 2. Create the toast element
    const toast = document.createElement('div');
    toast.className = `toast-notification toast-${type}`;
    
    // Add text message + manual close button
    toast.innerHTML = `
        <span>${message}</span>
        <button class="toast-close-btn" aria-label="Close notification">&times;</button>
    `;

    container.appendChild(toast);

    // 3. Trigger entry animation in next animation frame
    requestAnimationFrame(() => {
        toast.classList.add('toast-show');
    });

    // Helper for graceful exit removal
    const dismissToast = () => {
        toast.classList.remove('toast-show');
        toast.addEventListener('transitionend', () => {
            toast.remove();
        }, { once: true });
    };

    // Manual close trigger on button click
    toast.querySelector('.toast-close-btn').addEventListener('click', dismissToast);

    // Auto dismiss timer
    if (durationMs > 0) {
        setTimeout(dismissToast, durationMs);
    }
}

// Global state object for managing account upgrades
let BUSINESS_UPGRADE_WIZARD = {
    otpCode: null,
    cooldownInterval: null,
    cooldownSeconds: 0
};

/**
 * Step 1: Initiate Account Upgrade Workflow - Password Verification Modal
 */
function initiateBusinessAccountUpgradeSequence() {
    if (!APP_STATE.currentUser) {
        showTopRightToast("Please log in to upgrade your account.", "info");
        return;
    }

    const currentAccountType = APP_STATE.currentUser.accountType || APP_STATE.currentUser.type || 'personal';
    if (currentAccountType === 'business') {
        showTopRightToast("Your account is already registered as a Business Account.", "info");
        return;
    }

    // Reuse existing confirm modal or build password verification modal inline
    let pwdModal = document.getElementById("upgrade-password-modal");
    if (pwdModal) pwdModal.remove();

    pwdModal = document.createElement("div");
    pwdModal.id = "upgrade-password-modal";
    pwdModal.style.cssText = "position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 9999; display: flex; align-items: center; justify-content: center;";

    pwdModal.innerHTML = `
        <div style="background: white; border-radius: 8px; max-width: 400px; width: 90%; padding: 24px; box-shadow: 0 10px 25px rgba(0,0,0,0.15);">
            <h3 style="margin-top:0; color:var(--fort-blue-dark, #0d233a);">Confirm Password</h3>
            <p style="font-size:0.88rem; color:#555; margin-bottom:16px;">Verify your account credentials before upgrading your account to a Business Account (₦2,500 fee):</p>
            
            <div style="margin-bottom:16px;">
                <label style="display:block; font-size:0.8rem; margin-bottom:4px; font-weight:600;">Account Password</label>
                <input type="password" id="upgrade-pwd-input" class="form-field-control" placeholder="Enter your password" style="width:100%; padding:8px; box-sizing:border-box; border:1px solid #ccc; border-radius:4px;">
                <div id="upgrade-pwd-error" style="color:red; font-size:0.8rem; margin-top:4px; display:none;"></div>
            </div>

            <div style="display:flex; justify-content:flex-end; gap:8px;">
                <button class="btn-gray" style="padding:8px 16px; border:none; border-radius:4px; cursor:pointer;" onclick="document.getElementById('upgrade-password-modal').remove()">Cancel</button>
                <button class="btn-blue" style="background:#09a5db; color:white; border:none; padding:8px 16px; border-radius:4px; font-weight:600; cursor:pointer;" onclick="validateUpgradePasswordAndProceed()">Verify Password</button>
            </div>
        </div>
    `;

    document.body.appendChild(pwdModal);
}

/**
 * Validates password input against APP_STATE user records.
 */
function validateUpgradePasswordAndProceed() {
    const pwdInput = document.getElementById("upgrade-pwd-input");
    const errFeedback = document.getElementById("upgrade-pwd-error");
    const enteredPassword = pwdInput ? pwdInput.value.trim() : "";

    const actualSecret = APP_STATE.currentUser.secretKey || APP_STATE.currentUser.password || "";

    if (!enteredPassword || enteredPassword !== actualSecret) {
        if (errFeedback) {
            errFeedback.innerText = "Invalid password. Please check your password and try again.";
            errFeedback.style.display = "block";
        }
        return;
    }

    // Close password modal
    document.getElementById("upgrade-password-modal").remove();

    // Trigger Step 2: Send OTP and launch OTP Modal
    sendBusinessUpgradeEmailOtpWorkflow(true);
}

/**
 * Step 2: OTP Generation & EmailJS Sending Logic (Fixed)
 */
async function sendBusinessUpgradeEmailOtpWorkflow(isInitialLaunch = false) {
    const userObj = (typeof APP_STATE !== 'undefined' && APP_STATE.currentUser) ? APP_STATE.currentUser : {};
    
    // Fallback email retrieval
    const targetEmail = userObj.identifierText || userObj.email || "";
    
    if (!targetEmail || !targetEmail.includes("@")) {
        const feedbackElement = document.getElementById("err-upgrade-otp-feedback");
        if (feedbackElement) {
            feedbackElement.innerText = "No valid email associated with this account.";
            feedbackElement.style.color = "red";
            feedbackElement.style.display = "block";
        } else {
            alert("No valid email address found for this account.");
        }
        return;
    }

    const todayKeyStr = "otp_limit_" + new Date().toISOString().split('T')[0] + "_" + targetEmail.toLowerCase();
    
    let dailyAttemptsCount = parseInt(localStorage.getItem(todayKeyStr) || "0", 10);
    if (dailyAttemptsCount >= 5) {
        if (!isInitialLaunch) {
            const feedbackElement = document.getElementById("err-upgrade-otp-feedback");
            if (feedbackElement) {
                feedbackElement.innerText = "Maximum daily limit reached (5 OTPs per day).";
                feedbackElement.style.color = "red";
                feedbackElement.style.display = "block";
            }
        } else {
            renderBusinessUpgradeOtpModal();
            setTimeout(() => {
                const feedbackElement = document.getElementById("err-upgrade-otp-feedback");
                if (feedbackElement) {
                    feedbackElement.innerText = "Maximum daily limit reached (5 OTPs per day).";
                    feedbackElement.style.color = "red";
                    feedbackElement.style.display = "block";
                }
            }, 50);
        }
        return;
    }

    // Generate 4-digit code
    const freshOtpCode = Math.floor(1000 + Math.random() * 9000);
    BUSINESS_UPGRADE_WIZARD.otpCode = freshOtpCode;

    if (!isInitialLaunch) {
        const feedbackElement = document.getElementById("err-upgrade-otp-feedback");
        if (feedbackElement) {
            feedbackElement.innerText = "Sending fresh code...";
            feedbackElement.style.color = "blue";
            feedbackElement.style.display = "block";
        }
    } else {
        renderBusinessUpgradeOtpModal();
    }

    // Check if EmailJS SDK is attached to window
    if (!window.emailjs) {
        console.error("EmailJS SDK not loaded on window.");
        const feedbackElement = document.getElementById("err-upgrade-otp-feedback");
        if (feedbackElement) {
            feedbackElement.innerText = "Email service unavailable. Please refresh and try again.";
            feedbackElement.style.color = "red";
            feedbackElement.style.display = "block";
        }
        return;
    }

    try {
        // Start resend cooldown only when send is attempted
        initiateUpgradeOtpResendCooldown();

        const templateParams = {
            to_email: targetEmail,
            email: targetEmail, // Fallback alias
            user_name: userObj.identityName || userObj.username || "Valued Customer",
            to_name: userObj.identityName || userObj.username || "Valued Customer", // Fallback alias
            otp_code: freshOtpCode,
            code: freshOtpCode // Fallback alias
        };

        // Send via EmailJS
        const response = await window.emailjs.send(
            "service_ejag5pe", 
            "template_nzub7tk", 
            templateParams
        );

        console.log("EmailJS Success:", response.status, response.text);

        // Increment attempts count only after successful API call
        dailyAttemptsCount++;
        localStorage.setItem(todayKeyStr, dailyAttemptsCount.toString());

        const feedbackElement = document.getElementById("err-upgrade-otp-feedback");
        if (feedbackElement) {
            feedbackElement.innerText = `Verification code sent to ${targetEmail}`;
            feedbackElement.style.color = "green";
            feedbackElement.style.display = "block";
        }
    } catch (sendErr) {
        console.error("EmailJS dispatch failed:", sendErr);
        const feedbackElement = document.getElementById("err-upgrade-otp-feedback");
        if (feedbackElement) {
            feedbackElement.innerText = "Failed to send code. Verify connection or email setup.";
            feedbackElement.style.color = "red";
            feedbackElement.style.display = "block";
        }
    }
}

/**
 * Handles 30-second resend timer cooldown for Upgrade OTP
 */
function initiateUpgradeOtpResendCooldown() {
    if (BUSINESS_UPGRADE_WIZARD.cooldownInterval) {
        clearInterval(BUSINESS_UPGRADE_WIZARD.cooldownInterval);
    }

    BUSINESS_UPGRADE_WIZARD.cooldownSeconds = 30;

    BUSINESS_UPGRADE_WIZARD.cooldownInterval = setInterval(() => {
        BUSINESS_UPGRADE_WIZARD.cooldownSeconds--;
        
        const resendLinkNode = document.getElementById("upgrade-otp-resend-link");
        if (resendLinkNode) {
            if (BUSINESS_UPGRADE_WIZARD.cooldownSeconds > 0) {
                resendLinkNode.innerText = `Resend in ${BUSINESS_UPGRADE_WIZARD.cooldownSeconds}s`;
                resendLinkNode.style.opacity = "0.5";
                resendLinkNode.style.fontWeight = "400";
                resendLinkNode.style.pointerEvents = "none";
            } else {
                resendLinkNode.innerText = "Resend";
                resendLinkNode.style.opacity = "1";
                resendLinkNode.style.fontWeight = "600";
                resendLinkNode.style.pointerEvents = "auto";
                clearInterval(BUSINESS_UPGRADE_WIZARD.cooldownInterval);
                BUSINESS_UPGRADE_WIZARD.cooldownInterval = null;
            }
        } else if (BUSINESS_UPGRADE_WIZARD.cooldownSeconds <= 0) {
            clearInterval(BUSINESS_UPGRADE_WIZARD.cooldownInterval);
            BUSINESS_UPGRADE_WIZARD.cooldownInterval = null;
        }
    }, 1000);
}

/**
 * Renders Step 2 Modal UI for OTP Input
 */
function renderBusinessUpgradeOtpModal() {
    let otpModal = document.getElementById("upgrade-otp-modal");
    if (otpModal) otpModal.remove();

    const maskedTargetEmail = APP_STATE.currentUser.identifierText || "user@fortmart.com";
    const secondsLeft = BUSINESS_UPGRADE_WIZARD.cooldownSeconds || 0;
    const textLabel = secondsLeft > 0 ? `Resend in ${secondsLeft}s` : "Resend";
    const opacityStyle = secondsLeft > 0 ? "0.5" : "1";
    const weightStyle = secondsLeft > 0 ? "400" : "600";
    const pointerEventsStyle = secondsLeft > 0 ? "none" : "auto";

    otpModal = document.createElement("div");
    otpModal.id = "upgrade-otp-modal";
    otpModal.style.cssText = "position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 9999; display: flex; align-items: center; justify-content: center;";

    otpModal.innerHTML = `
        <div style="background: white; border-radius: 8px; max-width: 420px; width: 90%; padding: 24px; box-shadow: 0 10px 25px rgba(0,0,0,0.15);">
            <h3 style="margin-top:0; color:var(--fort-blue-dark, #0d233a);">Verify Email Identity</h3>
            <p style="font-size:0.92rem; color:var(--fort-blue-dark); line-height: 1.5; margin-top:12px; font-weight: 500;">
                Enter the OTP sent to <strong>${maskedTargetEmail}</strong>
            </p>
            
            <div style="margin-top:15px;">
                <label style="display:block; font-size:0.8rem; margin-bottom:4px; font-weight:600;">Input 4-Digit OTP Code:</label>
                <input type="text" id="upgrade-otp-input" class="form-field-control" placeholder="X X X X" maxlength="4" style="text-align:center; font-size:1.25rem; letter-spacing:8px; width:100%; padding:8px; box-sizing:border-box; border:1px solid #ccc; border-radius:4px;">
                <div id="err-upgrade-otp-feedback" style="color: red; font-size: 0.8rem; margin-top: 4px; display:none;"></div>
            </div>

            <div style="margin-top: 10px; font-size: 0.85rem;">
                <span>Didn't receive message? </span>
                <a href="javascript:void(0)" 
                   id="upgrade-otp-resend-link"
                   onclick="if(BUSINESS_UPGRADE_WIZARD.cooldownSeconds <= 0) sendBusinessUpgradeEmailOtpWorkflow(false);" 
                   style="color: #007bff; font-weight: ${weightStyle}; opacity: ${opacityStyle}; pointer-events: ${pointerEventsStyle}; text-decoration: none;">${textLabel}</a>
            </div>

            <p style="font-size:0.85rem; color:#666; line-height: 1.4; margin-top:12px;">
                Note: Check your spam folder if the code isn't in your primary inbox and tagged the message "not spam".
            </p>
            
            <div style="display:flex; justify-content:flex-end; gap:8px; margin-top: 20px;">
                <button class="btn-gray" style="padding:8px 16px; border:none; border-radius:4px; cursor:pointer;" onclick="closeUpgradeOtpModal()">Cancel</button>
                <button class="btn-blue" style="background:#09a5db; color:white; border:none; padding:8px 16px; border-radius:4px; font-weight:600; cursor:pointer;" onclick="executeVerifyUpgradeOtpSubmission()">Verify OTP</button>
            </div>
        </div>
    `;

    document.body.appendChild(otpModal);
}

function closeUpgradeOtpModal() {
    if (BUSINESS_UPGRADE_WIZARD.cooldownInterval) {
        clearInterval(BUSINESS_UPGRADE_WIZARD.cooldownInterval);
        BUSINESS_UPGRADE_WIZARD.cooldownInterval = null;
    }
    const modal = document.getElementById("upgrade-otp-modal");
    if (modal) modal.remove();
}

/**
 * Validates typed OTP input against BUSINESS_UPGRADE_WIZARD.otpCode
 */
function executeVerifyUpgradeOtpSubmission() {
    const inputField = document.getElementById("upgrade-otp-input");
    const feedback = document.getElementById("err-upgrade-otp-feedback");

    const enteredOtp = inputField ? inputField.value.trim() : "";
    const expectedOtp = String(BUSINESS_UPGRADE_WIZARD.otpCode || "");

    if (!enteredOtp || enteredOtp !== expectedOtp) {
        if (feedback) {
            feedback.innerText = "Invalid verification token. Please verify entry values.";
            feedback.style.color = "red";
            feedback.style.display = "block";
        }
        return;
    }

    // Clear timers and close modal
    closeUpgradeOtpModal();

    // Trigger Step 3: Launch Fort Mart Final Paystack Confirmation Modal
    launchBusinessUpgradePaystackConfirmationModal();
}

/**
 * Step 3: Final Fort Mart Confirmation Modal prior to Paystack Checkout launch
 */
function launchBusinessUpgradePaystackConfirmationModal() {
    let checkoutModal = document.getElementById("upgrade-paystack-checkout-modal");
    if (checkoutModal) checkoutModal.remove();

    checkoutModal = document.createElement("div");
    checkoutModal.id = "upgrade-paystack-checkout-modal";
    checkoutModal.style.cssText = "position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 9999; display: flex; align-items: center; justify-content: center;";

    const userEmail = APP_STATE.currentUser.identifierText || 'user@fortmart.com';
    const upgradePrice = 2500; // 2,500 Naira

    checkoutModal.innerHTML = `
        <div class="paystack-modal-box" style="background: white; border-radius: 8px; max-width: 420px; width: 100%; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.15); border: 1px solid var(--fort-gray-border, #ccc);">
            <div class="paystack-header-brand" style="background-color: #09a5db; color: white; padding: 20px; text-align: center;">
                <h3 style="margin:0; color:white;">Fort Mart Gateway</h3>
                <span style="font-size:0.75rem; opacity:0.9;">Account Plan Upgrade to Business Account</span>
            </div>
            <div class="paystack-body-content" style="padding: 24px;">
                <p style="font-size:0.85rem; color:var(--fort-blue-dark, #0d233a); margin-bottom:12px;">You are authorizing a one-time payment to upgrade your account to a <strong>Business (Commercial) Account</strong>.</p>
                <div class="form-input-container" style="margin-bottom:10px;">
                    <label style="display:block; font-size:0.8rem; margin-bottom:4px;">Email Address</label>
                    <input type="text" id="upgrade-paystack-email-field" class="form-field-control" value="${userEmail}" disabled style="width:100%; padding:8px; box-sizing:border-box;">
                </div>
                <div class="form-input-container" style="margin-bottom:14px;">
                    <label style="display:block; font-size:0.8rem; margin-bottom:4px;">Fee Amount</label>
                    <input type="text" class="form-field-control" value="₦${upgradePrice.toLocaleString()}" disabled style="width:100%; padding:8px; box-sizing:border-box;">
                </div>
            </div>
            <div class="paystack-footer-row" style="padding: 16px 24px; background: #f9f9f9; border-top: 1px solid #eee; display: flex; justify-content: space-between;">
                <button class="btn-gray" style="padding:8px 16px; border:none; border-radius:4px; cursor:pointer;" onclick="document.getElementById('upgrade-paystack-checkout-modal').remove()">Cancel</button>
                <button class="btn-blue" style="background-color:#3bb75e; color:white; border:none; padding:8px 16px; border-radius:4px; font-weight:700; cursor:pointer;" onclick="executeBusinessUpgradePaystackIframePopRuntime()">Proceed to Payment Method</button>
            </div>
        </div>
    `;

    document.body.appendChild(checkoutModal);
}

/**
 * Step 4: Paystack Runtime Initialization Execution
 */
function executeBusinessUpgradePaystackIframePopRuntime() {
    if (typeof PaystackPop === 'undefined') {
        showTopRightToast("Paystack SDK not loaded! Check your internet connection.", "info");
        return;
    }

    const emailField = document.getElementById("upgrade-paystack-email-field");
    const userEmail = emailField ? emailField.value : APP_STATE.currentUser.identifierText;

    const userUid = APP_STATE.currentUser ? APP_STATE.currentUser.uid : 'GUEST_USER';
    const upgradePrice = 2500; // 2500 NGN

    // Close preview modal
    const modal = document.getElementById('upgrade-paystack-checkout-modal');
    if (modal) modal.remove();

    let paymentConfig = {
        key: 'pk_test_8e350f62114983f1cd23b0944668d435a6e74214',
        email: userEmail,
        amount: upgradePrice * 100, // Amount in kobo (250,000 kobo = 2,500 NGN)
        currency: "NGN",
        ref: 'FT-BUS-UPGRADE-' + userUid + '-' + Math.floor((Math.random() * 1000000000) + 1),
        metadata: {
            upgrade_type: "business_account",
            user_uid: userUid
        },
        callback: function(response) {
            console.log("Business Upgrade Payment successful response:", response);
            processBusinessUpgradePaymentSuccess();
        },
        onClose: function() {
            showTopRightToast('Payment window closed by customer session.', "info");
        }
    };

    try {
        let handler = PaystackPop.setup(paymentConfig);
        handler.openIframe();
    } catch (error) {
        console.error("Paystack Execution Error:", error);
        showTopRightToast("Error launching Paystack modal: " + error.message, "error");
    }
}

/**
 * Step 5: Post-Payment Business Account Transition and Admin Notification
 */
/**
 * Step 5: Post-Payment Business Account Transition and Admin Notification
 */
async function processBusinessUpgradePaymentSuccess() {
    const userUid = APP_STATE.currentUser.uid || APP_STATE.currentUser.id;
    const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;

    if (!db) {
        showTopRightToast("Supabase client is not ready yet.", "error");
        return;
    }

    const updatedBusinessName =
        APP_STATE.currentUser.businessName ||
        APP_STATE.currentUser.identityName ||
        APP_STATE.currentUser.username ||
        "Corporate Entity";

    const updatedBusinessInfo =
        APP_STATE.currentUser.businessInfo &&
        APP_STATE.currentUser.businessInfo !== "No descriptions detailed yet."
            ? APP_STATE.currentUser.businessInfo
            : "Commercial business distribution account profile workspace.";

    // 1. Save updated account_type, business_name, and business_info to Supabase 'users' table
    const { data: updatedUserRow, error: updateError } = await db
        .from("users")
        .update({
            account_type: "business",
            business_name: updatedBusinessName,
            business_info: updatedBusinessInfo
        })
        .eq("uid", userUid)
        .select()
        .single();

    if (updateError) {
        console.error("Failed to update business account details in Supabase:", updateError.message);
        showTopRightToast("Payment received, but failed to save upgrade to database: " + updateError.message, "error");
        return;
    }

    // 2. Synchronize matching user record in SYSTEM_DATABASE.users
    const targetUserRecord = SYSTEM_DATABASE.users.find(u => u.uid === userUid || u.id === userUid);
    if (targetUserRecord) {
        targetUserRecord.accountType = updatedUserRow.account_type;
        targetUserRecord.account_type = updatedUserRow.account_type;
        targetUserRecord.type = updatedUserRow.account_type;
        targetUserRecord.businessName = updatedUserRow.business_name;
        targetUserRecord.business_name = updatedUserRow.business_name;
        targetUserRecord.businessInfo = updatedUserRow.business_info;
        targetUserRecord.business_info = updatedUserRow.business_info;
    }

    // 3. Synchronize current active runtime state
    APP_STATE.currentUser.accountType = updatedUserRow.account_type;
    APP_STATE.currentUser.account_type = updatedUserRow.account_type;
    APP_STATE.currentUser.type = updatedUserRow.account_type;
    APP_STATE.currentUser.businessName = updatedUserRow.business_name;
    APP_STATE.currentUser.business_name = updatedUserRow.business_name;
    APP_STATE.currentUser.businessInfo = updatedUserRow.business_info;
    APP_STATE.currentUser.business_info = updatedUserRow.business_info;

    // 4. Send persistent system notification via admin chat thread & Supabase
    if (typeof sendFortMartAdminSystemNotification === "function") {
        await sendFortMartAdminSystemNotification(
            userUid,
            "Your account has been successfully upgraded to a Business Account. You now have full access to business features on Fort Mart.",
            {
                title: "Congratulations",
                level: "success"
            }
        );
    }

    // 5. Commit local sync marker & refresh UI views
    if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
        syncPlatformDatabaseStateToWebStorage();
    }

    showTopRightToast("Payment successful! Your account has been upgraded to a Business Account.", "success");

    if (typeof initializeProfileDetailsAccountManagementFieldsValues === "function") {
        initializeProfileDetailsAccountManagementFieldsValues();
    }
    if (typeof renderAccountInventoryLedgerManagementDashboardGrid === "function") {
        renderAccountInventoryLedgerManagementDashboardGrid();
    }
    if (typeof renderUserConversationsLogRoster === "function") {
        renderUserConversationsLogRoster();
    }
    if (typeof renderMarketplaceProductsDisplayLoop === "function") {
        renderMarketplaceProductsDisplayLoop();
    }
}

function launchadvertismentofBusinessUpgrade() {
    const modalContentTargetNode = document.getElementById("auth-modal-content");
    modalContentTargetNode.innerHTML = `
        <h3>Upgrade Account To Business To Publish Products</h3>
    
        <div style="margin-top: 14px; padding: 12px; background: #eef9ff; border: 1px solid #bbeeef; border-radius: 6px; text-align: center;">
            <p style="font-size: 0.85rem; color: #0d233a; margin-bottom: 8px;">
                Want to list products and unlock commercial tools?
            </p>
            <button class="btn-blue" style="background-color: #09a5db; color: white; border: none; padding: 8px 16px; border-radius: 4px; font-weight: 700; cursor: pointer;" onclick="closeActiveModalDirectly('auth-modal'); initiateBusinessAccountUpgradeSequence()">
                Upgrade Account to Business (₦2,500)
            </button>
        </div>        
        <div class="btn-group">
            <button onclick="closeActiveModalDirectly('auth-modal')" class="btn-gray">Close</button> 
        </div>
    `;
    document.getElementById("auth-modal").classList.add("active"); 
}

/**
 * Admin User List Rendering Engine
 * Filters and displays accounts sorted by creation date (newest first).
 */
function renderAdminUsersManagementList() {
    const listContainer = document.getElementById("admin-users-list-container");
    const searchInput = document.getElementById("admin-user-search-bar");
    if (!listContainer) return;

    const searchTerm = searchInput ? searchInput.value.toLowerCase().trim() : "";

    // 1. Filter out admin self-account and apply search query matching
    let filteredUsers = SYSTEM_DATABASE.users.filter(u => {
        if (u.uid === 'admin' || u.id === 'admin') return false;
        
        const nameMatch = (u.identityName || u.username || '').toLowerCase().includes(searchTerm);
        const emailMatch = (u.identifierText || '').toLowerCase().includes(searchTerm);
        const statusMatch = (u.verificationStatus || u.status || '').toLowerCase().includes(searchTerm);
        const typeMatch = (u.accountType || u.type || '').toLowerCase().includes(searchTerm);
        
        return nameMatch || emailMatch || statusMatch || typeMatch;
    });

    // 2. Sort accounts from most recently created to least recently created
    filteredUsers.sort((a, b) => {
        const timeA = parseInt(String(a.uid || a.id).replace('user_', ''), 10) || 0;
        const timeB = parseInt(String(b.uid || b.id).replace('user_', ''), 10) || 0;
        return timeB - timeA;
    });

    // 3. Render account listing DOM nodes
    if (filteredUsers.length === 0) {
        listContainer.innerHTML = `<div style="padding:12px; color:var(--fort-gray-slate); text-align:center; font-style:italic;">No user accounts found matching criteria.</div>`;
        return;
    }

    let listHTML = "";
    filteredUsers.forEach(user => {
        const userId = user.uid || user.id;
        const displayName = user.identityName || user.username || "Unnamed User";
        const email = user.identifierText || "No Contact";
        const accountType = user.accountType || user.type || "personal";
        const status = user.verificationStatus || user.status || "unverified";
        const avatar = user.avatar || "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23a0aec0'><path d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z'/></svg>";

        const isVerified = status === "verified";
        const badgeBg = isVerified ? "#e6fffa" : "#fff5f5";
        const badgeColor = isVerified ? "#234e52" : "#9b2c2c";
        const badgeBorder = isVerified ? "#b2f5ea" : "#feb2b2";

        listHTML += `
            <div class="admin-user-card-item" onclick="launchDetailedUserProfileContextOverlaySummaryModal('${userId}')" style="display:flex; align-items:center; gap:12px; padding:10px 14px; background:#fff; border:1px solid #e2e8f0; border-radius:8px; cursor:pointer; transition:all 0.2s;" onmouseover="this.style.borderColor='#cbd5e0'; this.style.background='#f8fafc';" onmouseout="this.style.borderColor='#e2e8f0'; this.style.background='#fff';">
                <img src="${avatar}" style="width:42px; height:42px; border-radius:50%; object-fit:cover; border:1px solid #cbd5e0;" alt="Avatar">
                <div style="flex:1; min-width:0;">
                    <div style="display:flex; align-items:center; gap:8px;">
                        <h4 style="margin:0; font-size:0.92rem; color:var(--fort-blue-dark); text-overflow:ellipsis; overflow:hidden; white-space:nowrap;">${displayName}</h4>
                        <span style="font-size:0.7rem; font-weight:700; text-transform:uppercase; padding:2px 6px; border-radius:4px; background:${badgeBg}; color:${badgeColor}; border:1px solid ${badgeBorder};">${status}</span>
                    </div>
                    <div style="font-size:0.8rem; color:var(--fort-gray-slate); margin-top:2px;">
                        Email: <strong>${email}</strong> | Type: <span style="text-transform:capitalize;">${accountType}</span>
                    </div>
                </div>
                <button class="btn-blue" style="padding:4px 10px; font-size:0.75rem;" onclick="event.stopPropagation(); launchDetailedUserProfileContextOverlaySummaryModal('${userId}')">Manage</button>
            </div>
        `;
    });

    listContainer.innerHTML = listHTML;
}

const ad1 = {
    type: 'image',
    header: 'Need a Custom Website!',
    text: 'Try Fort Developers <br> (createawebsite.fortdevelopers.com.ng)',
    src: 'flyer-fort-2_ewnab_landscape.png',
    url: 'createawebsite.fortdevelopers.com.ng'
};

const ad2 = {
    type: 'image',
    header: 'Need a Custom Website!',
    text: 'Try Fort Developers <br> (ccreateawebsite.fortdevelopers.com.ng)',
    src: 'flyer-fort-landscape.png',
    url: 'https://createawebsite.fortdevelopers.com.ng'
};

const ads = [ad1, ad2];

function setupAdModal() {
    // Retrieve previous index from localStorage, or default to -1 if not set
    let lastIndex = parseInt(localStorage.getItem('lastAdIndex'), 10);
    if (isNaN(lastIndex)) {
        lastIndex = -1;
    }

    // Calculate next index in sequence (loops back to 0 when end is reached)
    const nextIndex = (lastIndex + 1) % ads.length;
    
    // Save current index for the next run
    localStorage.setItem('lastAdIndex', nextIndex);

    const currentAd = ads[nextIndex];

    const headerEl = document.getElementById('ad-header');
    const textEl = document.getElementById('ad-text');
    const mediaContainer = document.getElementById('ad-media-container');
    const continueBtn = document.getElementById('ad-continue-btn');
    const visitBtn = document.getElementById('ad-visit-btn');

    // Populate header, text, and visit button
    headerEl.innerText = currentAd.header;
    textEl.innerHTML = `<strong>${currentAd.text}</strong>`;
    
    if (visitBtn) {
        visitBtn.href = currentAd.url;
    }

    mediaContainer.innerHTML = '';
    
    // Open URL when clicking the container (opens in new tab)
    mediaContainer.style.cursor = 'pointer';
    mediaContainer.onclick = (e) => {
        // Prevent triggering redirect if the user interacts with video controls
        if (e.target.tagName !== 'VIDEO') {
            window.open(currentAd.url, '_blank', 'noopener,noreferrer');
        }
    };

    // Render appropriate media element
    if (currentAd.type === 'video') {
        const video = document.createElement('video');
        video.src = currentAd.src;
        video.autoplay = true;
        video.muted = true; // Required for reliable autoplay across browsers
        video.playsInline = true;
        video.controls = true;
        
        // Open URL when clicking video background without triggering play/pause controls conflict
        video.addEventListener('click', (e) => {
            // If controls area isn't being clicked directly
            e.stopPropagation();
            window.open(currentAd.url, '_blank', 'noopener,noreferrer');
        });

        mediaContainer.appendChild(video);
    } else {
        const img = document.createElement('img');
        img.src = currentAd.src;
        img.alt = currentAd.header;
        mediaContainer.appendChild(img);
    }

    // Enforce 7-second timer for ALL ad types
    continueBtn.disabled = true;
    let countdown = 7;
    continueBtn.innerText = `Continue in ${countdown}s`;

    const timer = setInterval(() => {
        countdown--;
        if (countdown > 0) {
            continueBtn.innerText = `Continue in ${countdown}s`;
        } else {
            clearInterval(timer);
            continueBtn.disabled = false;
            continueBtn.innerText = 'Continue';
        }
    }, 1000);
}

function closeActiveModalDirectlyAd(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
    }
}

window.addEventListener('DOMContentLoaded', setupAdModal);


/**
 * Synchronizes admin dashboard counts directly from active system database state.
 */
function renderAdminDashboardMetricsCounters() {
    const userCountNode = document.getElementById("lbl-metric-total-users-count");
    const productCountNode = document.getElementById("lbl-metric-total-products-count");

    // Ensure database exists
    if (typeof SYSTEM_DATABASE === 'undefined') {
        window.SYSTEM_DATABASE = { users: [], products: [], chats: [] };
    }

    const totalUsers = Array.isArray(SYSTEM_DATABASE.users) ? SYSTEM_DATABASE.users.length : 0;
    const totalProducts = Array.isArray(SYSTEM_DATABASE.products) ? SYSTEM_DATABASE.products.length : 0;

    if (userCountNode) {
        userCountNode.innerText = `${totalUsers} Users`;
    }

    if (productCountNode) {
        productCountNode.innerText = `${totalProducts} Products`;
    }
}

/**
 * Directly modifies an active metric counter DOM element by an incremental delta.
 * @param {string} elementId - Target DOM ID (e.g. 'lbl-metric-total-products-count')
 * @param {number} deltaValue - Amount to change (+1 or -1)
 * @param {string} labelSuffix - Suffix text ('Products' or 'Users')
 */
function updateAdminDashboardMetricCount(elementId, deltaValue, labelSuffix) {
    const targetNode = document.getElementById(elementId);
    if (!targetNode) return;

    // Parse the leading integer out of the text (e.g., "5 Products" -> 5)
    let currentVal = parseInt(targetNode.innerText.replace(/\D/g, ''), 10);
    if (isNaN(currentVal)) currentVal = 0;

    const newVal = Math.max(0, currentVal + deltaValue);
    targetNode.innerText = `${newVal} ${labelSuffix}`;
}


window.addEventListener('DOMContentLoaded', () => {
    const urlParams = new URLSearchParams(window.location.search);
    const userId = urlParams.get('uid') || urlParams.get('user');

    if (userId) {
        // Pass false so it loads the profile without attempting to rewrite history
        launchDetailedUserProfileContextOverlaySummaryModal(userId, false);
    }
});

function handleInitialUrlRouting() {
    const urlParams = new URLSearchParams(window.location.search);
    const userId = urlParams.get('uid') || urlParams.get('user');
    const productId = urlParams.get('pid');

    if (productId) {
        launchComprehensiveProductSpecificationsExpandedModalView(productId, false);
    } else if (userId) {
        // Pass 'false' for pushToHistory so it doesn't overwrite the existing URL
        launchDetailedUserProfileContextOverlaySummaryModal(userId, false);
    }
}

// Attach listener
window.addEventListener('DOMContentLoaded', handleInitialUrlRouting);

const DEFAULT_AUTO_REPLY_MESSAGE =
    "Thank you for contacting us. We will evaluate your query and message you shortly.";

function getUserAutoReplyConfig(userRecord) {
    if (!userRecord) {
        return {
            enabled: false,
            message: DEFAULT_AUTO_REPLY_MESSAGE
        };
    }

    const enabled = Boolean(
        userRecord.autoReplyEnabled !== undefined
            ? userRecord.autoReplyEnabled
            : userRecord.auto_reply_enabled
    );

    const rawMessage =
        userRecord.autoReplyMessageText !== undefined
            ? userRecord.autoReplyMessageText
            : userRecord.auto_reply_message_text;

    const message =
        typeof rawMessage === "string" && rawMessage.trim().length > 0
            ? rawMessage.trim()
            : DEFAULT_AUTO_REPLY_MESSAGE;

    return { enabled, message };
}

function renderCurrentAutoReplyDisplay(messageText) {
    const displayEl = document.getElementById("txt-autoreply-current-display");
    if (!displayEl) return;

    const resolved =
        typeof messageText === "string" && messageText.trim().length > 0
            ? messageText.trim()
            : DEFAULT_AUTO_REPLY_MESSAGE;

    displayEl.textContent = resolved;
}

function openAutoReplyEditor() {
    const editorNode = document.getElementById("autoreply-text-input-node");
    const textarea = document.getElementById("txt-cfg-autoreply-message");
    const currentDisplay = document.getElementById("txt-autoreply-current-display");

    if (textarea) {
        const currentCfg = getUserAutoReplyConfig(APP_STATE?.currentUser);
        const activeText = currentDisplay && currentDisplay.textContent.trim()
            ? currentDisplay.textContent.trim()
            : currentCfg.message;
        textarea.value = activeText;
        textarea.focus();
    }

    if (editorNode) {
        editorNode.classList.remove("hidden-node");
    }
}

function cancelAutoReplyEdit() {
    const editorNode = document.getElementById("autoreply-text-input-node");
    const textarea = document.getElementById("txt-cfg-autoreply-message");
    const cfg = getUserAutoReplyConfig(APP_STATE?.currentUser);

    if (textarea) {
        textarea.value = cfg.message;
    }
    if (editorNode) {
        editorNode.classList.add("hidden-node");
    }
}

async function saveAutoReplyMessageEdit() {
    const textarea = document.getElementById("txt-cfg-autoreply-message");
    const editorNode = document.getElementById("autoreply-text-input-node");
    const rawText = textarea ? textarea.value.trim() : "";
    const finalMessage = rawText.length > 0 ? rawText : DEFAULT_AUTO_REPLY_MESSAGE;

    if (textarea) {
        textarea.value = finalMessage;
    }
    renderCurrentAutoReplyDisplay(finalMessage);

    if (editorNode) {
        editorNode.classList.add("hidden-node");
    }

    await updateChatConfigurationState(finalMessage);

    if (typeof showTopRightToast === "function") {
        showTopRightToast("Auto-reply message updated.", "success");
    }
}

function handleAutoReplySwitchToggle(isEnabled) {
    updateChatConfigurationState(null, Boolean(isEnabled));
}

// Keep compatibility if any external call references toggleAutoReplyTextInputNode
function toggleAutoReplyTextInputNode(isEnabled) {
    handleAutoReplySwitchToggle(isEnabled);
}

async function updateChatConfigurationState(overrideMessage = null, overrideEnabled = null) {
    const autoReplyCheckbox = document.getElementById("chk-cfg-autoreply");
    const autoReplyTextarea = document.getElementById("txt-cfg-autoreply-message");
    const currentDisplay = document.getElementById("txt-autoreply-current-display");

    const autoReplyEnabled =
        typeof overrideEnabled === "boolean"
            ? overrideEnabled
            : autoReplyCheckbox
                ? Boolean(autoReplyCheckbox.checked)
                : false;

    const rawText =
        typeof overrideMessage === "string"
            ? overrideMessage
            : autoReplyTextarea && autoReplyTextarea.value.trim().length > 0
                ? autoReplyTextarea.value.trim()
                : currentDisplay && currentDisplay.textContent.trim().length > 0
                    ? currentDisplay.textContent.trim()
                    : DEFAULT_AUTO_REPLY_MESSAGE;

    const autoReplyMessageText = rawText.trim().length > 0 ? rawText.trim() : DEFAULT_AUTO_REPLY_MESSAGE;

    if (autoReplyCheckbox) {
        autoReplyCheckbox.checked = autoReplyEnabled;
    }
    renderCurrentAutoReplyDisplay(autoReplyMessageText);

    if (typeof APP_STATE !== "undefined") {
        APP_STATE.chatConfiguration = {
            ...(APP_STATE.chatConfiguration || {}),
            autoReplyEnabled,
            autoReplyMessageText
        };

        if (APP_STATE.currentUser) {
            APP_STATE.currentUser.autoReplyEnabled = autoReplyEnabled;
            APP_STATE.currentUser.auto_reply_enabled = autoReplyEnabled;
            APP_STATE.currentUser.autoReplyMessageText = autoReplyMessageText;
            APP_STATE.currentUser.auto_reply_message_text = autoReplyMessageText;

            const currentUid = String(APP_STATE.currentUser.uid || APP_STATE.currentUser.id || "");
            const usersList = Array.isArray(SYSTEM_DATABASE?.users) ? SYSTEM_DATABASE.users : [];
            const dbUser = usersList.find(u => u && String(u.uid || u.id) === currentUid);
            if (dbUser) {
                dbUser.autoReplyEnabled = autoReplyEnabled;
                dbUser.auto_reply_enabled = autoReplyEnabled;
                dbUser.autoReplyMessageText = autoReplyMessageText;
                dbUser.auto_reply_message_text = autoReplyMessageText;
            }

            const db = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
            if (db && currentUid) {
                const { error } = await db
                    .from("users")
                    .update({
                        auto_reply_enabled: autoReplyEnabled,
                        auto_reply_message_text: autoReplyMessageText
                    })
                    .eq("uid", currentUid);

                if (error) {
                    console.warn("Could not sync auto-reply settings to Supabase users table:", error.message);
                }
            }
        }
    }

    if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
        syncPlatformDatabaseStateToWebStorage();
    }
}

function hydrateChatSettingsFormFromCurrentUser() {
    const autoReplyCheckbox = document.getElementById("chk-cfg-autoreply");
    const autoReplyTextarea = document.getElementById("txt-cfg-autoreply-message");
    const editorNode = document.getElementById("autoreply-text-input-node");

    const cfg = getUserAutoReplyConfig(APP_STATE?.currentUser);

    if (autoReplyCheckbox) {
        autoReplyCheckbox.checked = cfg.enabled;
    }
    if (autoReplyTextarea) {
        autoReplyTextarea.value = cfg.message;
    }
    if (editorNode) {
        editorNode.classList.add("hidden-node");
    }

    renderCurrentAutoReplyDisplay(cfg.message);
}

async function persistSupabaseChatMessage({
  senderId = "SYSTEM_ADMIN",
  receiverId,
  text,
  messageType = "system",
  threadId = null
}) {
  if (!receiverId || !text) {
    throw new Error("persistSupabaseChatMessage requires receiverId and text.");
  }

  const client = window.supabaseClient || window.supabase;
  if (!client) {
    console.warn("Supabase client not initialized; keeping message in memory only.");
    return null;
  }

  const resolvedThreadId = threadId || `thread_${[senderId, receiverId].sort().join("_")}`;
  const nowIso = new Date().toISOString();

  // 1. Upsert thread if your schema uses chat_threads
  const { error: threadError } = await client
    .from("chat_threads")
    .upsert(
      {
        id: resolvedThreadId,
        user_id: receiverId,
        last_message: text,
        updated_at: nowIso
      },
      { onConflict: "id" }
    );

  if (threadError) {
    console.error("Failed to upsert chat_threads in Supabase:", threadError);
  }

  // 2. Insert message into chat_messages
  const payload = {
    thread_id: resolvedThreadId,
    sender_id: senderId,
    receiver_id: receiverId,
    text: text,
    type: messageType,
    created_at: nowIso
  };

  const { data, error } = await client
    .from("chat_messages")
    .insert([payload])
    .select()
    .single();

  if (error) {
    console.error("Failed to insert message into Supabase chat_messages:", error);
    throw error;
  }

  // 3. Keep local in-memory state synced for instant UI updates
  if (typeof SYSTEM_DATABASE === "object" && SYSTEM_DATABASE) {
    SYSTEM_DATABASE.chats = Array.isArray(SYSTEM_DATABASE.chats) ? SYSTEM_DATABASE.chats : [];
    SYSTEM_DATABASE.chats.push(data || payload);
  }

  if (typeof syncPlatformDatabaseStateToWebStorage === "function") {
    syncPlatformDatabaseStateToWebStorage();
  }

  return data || payload;
}

function formatPasswordChangeTimestamp(dateObj = new Date()) {
    return dateObj.toLocaleString([], {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
    });
}

async function notifyUserOfPasswordChange(targetUserId, sourceLabel, changedAtDate = new Date()) {
    if (typeof sendFortMartAdminSystemNotification !== "function" || !targetUserId) {
        return;
    }

    const formattedTime = formatPasswordChangeTimestamp(changedAtDate);
    const message = `Security Alert: Your account password was ${sourceLabel} on ${formattedTime}. If you did not make this change, contact support immediately.`;

    await sendFortMartAdminSystemNotification(targetUserId, message, {
        title: "Password Updated",
        level: "info"
    });
}

const FORT_MART_SUPPORT_AUTO_REPLY_TEXT =
    "Thank you for contacting Fort Mart Support. We have received your inquiry, and a member of our support team will review it and get back to you shortly.";

/**
 * Helper: Evaluates how many text and file messages a user has sent to Admin
 * since the Admin's last real (non-auto-reply) response.
 */
function getUnansweredAdminSupportQuota(thread, currentUid) {
    const messages = Array.isArray(thread?.messageLog) ? thread.messageLog : [];
    const currentUidStr = String(currentUid);

    let lastRealAdminIndex = -1;
    for (let i = messages.length - 1; i >= 0; i--) {
        const m = messages[i];
        if (!m || m.isDeletedForAll) continue;
        const sender = String(m.senderUid || "");
        const mid = String(m.mid || "");
        // Ignore automated support replies when checking if a live admin has answered
        if (sender === "admin" && !mid.startsWith("m_admin_auto_")) {
            lastRealAdminIndex = i;
            break;
        }
    }

    let textCount = 0;
    let fileCount = 0;

    for (let i = lastRealAdminIndex + 1; i < messages.length; i++) {
        const m = messages[i];
        if (!m || m.status === "failed" || m.isDeletedForAll) continue;
        if (String(m.senderUid) === currentUidStr) {
            if (m.isFile) {
                fileCount++;
            } else {
                textCount++;
            }
        }
    }

    return {
        textCount,
        fileCount,
        canSendText: textCount < 2,
        canSendFile: fileCount < 1
    };
}

function getTimeframeBounds(timeframeKey) {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;

    if (timeframeKey === "Today") {
        return { start: startOfToday, end: Infinity };
    }
    if (timeframeKey === "Yesterday") {
        return { start: startOfYesterday, end: startOfToday };
    }
    return { start: -Infinity, end: Infinity };
}

function parseRowTimestampMs(row) {
    if (!row) return null;
    const raw = row.created_at || row.createdAt || row.updated_at || row.updatedAt;
    if (!raw) return null;
    const ms = Date.parse(raw);
    return Number.isNaN(ms) ? null : ms;
}

function isRowInTimeframe(row, bounds) {
    const ms = parseRowTimestampMs(row);
    // If rows don't have created_at timestamps, include them in All-time,
    // or in Today/Yesterday only if you actually track timestamps on those tables.
    if (ms === null) {
        return bounds.start === -Infinity;
    }
    return ms >= bounds.start && ms < bounds.end;
}

async function syncSeenStatusForActiveThread(thread) {
    const currentUid = String(APP_STATE?.currentUser?.uid || APP_STATE?.currentUser?.id || "");
    const activeTargetUid = String(APP_STATE?.activeChatTargetUserHash || "");
    if (!thread || !currentUid || APP_STATE?.activeViewPage !== "messages") return;

    const participants = Array.isArray(thread.dynamicParticipants)
        ? thread.dynamicParticipants.map(String)
        : [];
    const isThreadCurrentlyOpen =
        participants.includes(currentUid) &&
        activeTargetUid !== "" &&
        participants.includes(activeTargetUid);

    if (!isThreadCurrentlyOpen) return;

    const beforeCount = (thread.messageLog || []).reduce(
        (acc, m) => acc + (Array.isArray(m.seenBy) ? m.seenBy.length : 0),
        0
    );

    await markThreadMessagesAsSeen(thread, currentUid);

    const afterCount = (thread.messageLog || []).reduce(
        (acc, m) => acc + (Array.isArray(m.seenBy) ? m.seenBy.length : 0),
        0
    );

    if (afterCount > beforeCount) {
        if (typeof renderUserConversationsLogRoster === "function") {
            renderUserConversationsLogRoster();
        }
        if (typeof refreshMessengerActiveStreamBubblesDisplayList === "function") {
            refreshMessengerActiveStreamBubblesDisplayList();
        }
    }
}

document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    const currentUid = String(APP_STATE?.currentUser?.uid || APP_STATE?.currentUser?.id || "");
    const targetUid = String(APP_STATE?.activeChatTargetUserHash || "");
    if (!currentUid || !targetUid || APP_STATE?.activeViewPage !== "messages") return;

    const activeThread = (SYSTEM_DATABASE.chats || []).find(t => {
        const participants = Array.isArray(t?.dynamicParticipants)
            ? t.dynamicParticipants.map(String)
            : [];
        return participants.includes(currentUid) && participants.includes(targetUid);
    });

    if (activeThread) {
        syncSeenStatusForActiveThread(activeThread);
    }
});

function setChatReplyContext(messageIdentifierKey) {
    if (!APP_STATE || !messageIdentifierKey) return;

    const currentUid = String(APP_STATE?.currentUser?.uid || APP_STATE?.currentUser?.id || "").trim();
    const targetUid = String(APP_STATE?.activeChatTargetUserHash || "").trim();
    if (!currentUid || !targetUid) return;

    const chats = Array.isArray(SYSTEM_DATABASE?.chats) ? SYSTEM_DATABASE.chats : [];
    const thread = chats.find(c =>
        Array.isArray(c?.dynamicParticipants) &&
        c.dynamicParticipants.map(String).includes(currentUid) &&
        c.dynamicParticipants.map(String).includes(targetUid)
    );
    if (!thread || !Array.isArray(thread.messageLog)) return;

    const targetMid = String(messageIdentifierKey);
    const msg = thread.messageLog.find(m => m && String(m.mid) === targetMid);
    if (!msg || msg.isDeletedForAll) return;

    const deletedByList = Array.isArray(msg.deletedBy) ? msg.deletedBy.map(String) : [];
    if (deletedByList.includes(currentUid)) return;

    const msgSenderUid = String(msg.senderUid ?? msg.sender_uid ?? "");
    const users = Array.isArray(SYSTEM_DATABASE?.users) ? SYSTEM_DATABASE.users : [];
    const senderUser = users.find(u => String(u?.uid || u?.id || "") === msgSenderUid);

    const senderName = msgSenderUid === currentUid
        ? "You"
        : (senderUser?.businessName || senderUser?.identityName || senderUser?.name || "User");

    const cleanText = String(msg.text ?? msg.body ?? "").trim();
    let previewText = cleanText;

    if (msg.isFile || msg.is_file) {
        const label = cleanText || (msg.isImage || msg.is_image ? "Image" : (msg.isVideo || msg.is_video ? "Video" : "Attachment"));
        if (msg.isImage || msg.is_image) {
            previewText = `📷 Photo: ${label}`;
        } else if (msg.isVideo || msg.is_video) {
            previewText = `🎥 Video: ${label}`;
        } else {
            previewText = `📁 File: ${label}`;
        }
    } else if (!previewText) {
        previewText = "Message";
    }

    APP_STATE.activeReplyToMessage = {
        mid: String(msg.mid),
        senderUid: msgSenderUid,
        senderName,
        text: previewText.slice(0, 120),
        isFile: Boolean(msg.isFile || msg.is_file)
    };

    if (typeof renderActiveChatComposerContextBar === "function") {
        renderActiveChatComposerContextBar();
    }

    const inputEl = document.getElementById("chat-text-input-field");
    if (inputEl) {
        inputEl.focus();
    }
}

function setChatProductAttachmentContext(productObj) {
    if (!productObj || !productObj.pid) {
        APP_STATE.activeAttachedProduct = null;
        renderActiveChatComposerContextBar();
        return;
    }

    const currency = (APP_STATE?.currentUser?.country === "Nigeria") ? "₦" : "$";
    APP_STATE.activeAttachedProduct = {
        pid: String(productObj.pid),
        name: String(productObj.name || "Product"),
        price: Number(productObj.price) || 0,
        coverPhoto: String(productObj.coverPhoto || productObj.image_url || ""),
        currency
    };

    renderActiveChatComposerContextBar();
}

function clearActiveChatComposerContext() {
    APP_STATE.activeReplyToMessage = null;
    APP_STATE.activeAttachedProduct = null;
    renderActiveChatComposerContextBar();
}

function renderActiveChatComposerContextBar() {
    const bar = document.getElementById("chat-context-preview-bar");
    const content = document.getElementById("chat-context-preview-content");
    if (!bar || !content) return;

    const replyObj = APP_STATE.activeReplyToMessage;
    const prodObj = APP_STATE.activeAttachedProduct;

    if (!replyObj && !prodObj) {
        bar.classList.add("hidden-node");
        content.innerHTML = "";
        return;
    }

    const escapeFn = typeof escapeRosterHtml === "function"
        ? escapeRosterHtml
        : (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

    let html = "";
    if (prodObj) {
        const thumb = prodObj.coverPhoto || "assets/placeholder-product.png";
        html += `
            <img src="${escapeFn(thumb)}" style="width:38px; height:38px; border-radius:6px; object-fit:cover;" alt="Product">
            <div style="min-width:0; flex:1;">
                <div style="font-size:0.72rem; font-weight:800; color:#0066ff;">🏷️ Product Inquiry</div>
                <div style="font-size:0.82rem; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeFn(prodObj.name)} (${escapeFn(prodObj.currency)}${prodObj.price.toLocaleString()})</div>
            </div>
        `;
    } else if (replyObj) {
        html += `
            <div style="min-width:0; flex:1;">
                <div style="font-size:0.72rem; font-weight:800; color:#0066ff;">↩️ Replying to ${escapeFn(replyObj.senderName)}</div>
                <div style="font-size:0.8rem; color:#4a5568; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeFn(replyObj.text)}</div>
            </div>
        `;
    }

    content.innerHTML = html;
    bar.classList.remove("hidden-node");
}

function scrollToQuotedChatMessage(targetMid) {
    if (!targetMid) return;
    const targetBubble = document.querySelector(`[data-message-mid="${CSS.escape(String(targetMid))}"]`);
    if (!targetBubble) return;

    targetBubble.scrollIntoView({ behavior: "smooth", block: "center" });
    targetBubble.classList.add("chat-bubble-highlight-flash");
    setTimeout(() => targetBubble.classList.remove("chat-bubble-highlight-flash"), 1400);
}

function extractChatAttachmentPath(fileUrl) {
    if (!fileUrl || typeof fileUrl !== "string") return null;
    const marker = "/object/public/chat-attachments/";
    const idx = fileUrl.indexOf(marker);
    if (idx === -1) return null;
    return decodeURIComponent(fileUrl.slice(idx + marker.length).split("?")[0]);
}

function resolveProductImageStoragePath(product) {
    if (!product || typeof product !== "object") return null;

    const directPath = product.imagePath || product.image_path || product.storagePath || product.storage_path;
    if (directPath && typeof directPath === "string") {
        return directPath.replace(/^\/+/, "");
    }

    const rawUrl = product.coverPhoto || product.image_url || product.imageUrl || product.image || "";
    if (!rawUrl || typeof rawUrl !== "string") return null;

    if (typeof extractProductStoragePath === "function") {
        const extracted = extractProductStoragePath(rawUrl);
        if (extracted) return extracted;
    }

    try {
        const parsed = new URL(rawUrl);
        const match = parsed.pathname.match(/\/storage\/v1\/object\/(?:public|sign|authenticated)\/product-images\/(.+)$/);
        if (match && match[1]) {
            return decodeURIComponent(match[1]);
        }
    } catch {
        // Ignore invalid URL strings
    }

    return null;
}

async function deleteProductImageFromSupabaseStorage(db, product) {
    const storagePath = resolveProductImageStoragePath(product);
    if (!db || !db.storage || !storagePath) return false;

    const { error } = await db.storage
        .from("product-images")
        .remove([storagePath]);

    if (error) {
        console.warn("Failed to delete product image from 'product-images' bucket:", error.message);
        return false;
    }

    return true;
}