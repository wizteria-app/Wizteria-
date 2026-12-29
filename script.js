// WIZTERIA SUPABASE CONNECTION

const WIZTERIA_URL = "https://vffskewlbfknksjzdwlb.supabase.co";

const WIZTERIA_KEY = "sb_publishable_5cFwdhvh2ZeDaXABewRciw_tH_A6Fms";

const wizteriaSupabase = window.supabase.createClient(
    WIZTERIA_URL,
    WIZTERIA_KEY
);


// PAGE NAVIGATION


function showPage(pageId) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.add("hidden");
    });

    const selectedPage = document.getElementById(pageId);

    if (!selectedPage) {
        alert("Page not found: " + pageId);
        return;
    }

    selectedPage.classList.remove("hidden");
}


async function showTab(tabId) {

    const selectedTab = document.getElementById(tabId);

    if (!selectedTab) {
        alert("Page not found: " + tabId);
        return;
    }

    // Protect the Admin dashboard
    if (tabId === "admin") {

        const { data: userData, error: authError } =
            await wizteriaSupabase.auth.getUser();

        if (authError || !userData.user) {
            alert("Please log in first.");
            return;
        }

        const { data: admin, error: adminError } =
            await wizteriaSupabase
                .from("admin_users")
                .select("user_id")
                .eq("user_id", userData.user.id)
                .maybeSingle();

        if (adminError || !admin) {
            alert("Administrator access required.");
            return;
        }
    }

    document.querySelectorAll(".tab").forEach(tab => {
        tab.classList.add("hidden");
    });

    selectedTab.classList.remove("hidden");

    if (tabId === "notifications") {
        loadNotifications();
    }

    if (tabId === "status") {
        loadStatuses();
        loadStatusPrivacySettings();
    }

    if (tabId === "admin") {

        loadAdminReports().catch(error => {
            const el = document.getElementById("adminReports");
            if (el) el.textContent = "Error: " + error.message;
        });

        loadAdminAccountReports().catch(error => {
            const el = document.getElementById("adminAccountReports");
            if (el) el.textContent = "Error: " + error.message;
        });

        loadSuspendedUsers().catch(error => {
            const el = document.getElementById("suspendedUsersList");
            if (el) el.textContent = "Error: " + error.message;
        });

        loadAdminActivityLogs().catch(error => {
            const el = document.getElementById("adminActivityLogs");
            if (el) el.textContent = "Error: " + error.message;
        });
    }

    if (tabId === "profile") {
        loadFollowCounts();
        loadPostsCount();
    }

if (tabId === "contacts") {
    loadMyContacts();
    loadIncomingContactRequests();
    loadOutgoingContactRequests();
    loadBlockedUsers();
}
}

// REAL ACCOUNT REGISTRATION

async function registerUser() {
    const name = document.getElementById("regName").value.trim();
    const username = document.getElementById("regUsername").value.trim();
    const email = document.getElementById("regEmail").value.trim();
    const password = document.getElementById("regPassword").value;

    if (!name || !username || !email || !password) {
        alert("Please complete all fields.");
        return;
    }

    if (password.length < 6) {
        alert("Your password must contain at least 6 characters.");
        return;
    }

    const { data, error } = await wizteriaSupabase.auth.signUp({
        email: email,
        password: password,
        options: {
            data: {
                full_name: name,
                username: username
            }
        }
    });

    if (error) {
        alert(error.message);
        return;
    }

    if (data.session) {
        document.getElementById("profileName").textContent =
            name + " (@" + username + ")";
const photoUrl = data.user.user_metadata.profile_photo_url;

if (photoUrl) {
    document.getElementById("profileImage").src = photoUrl;
    document.getElementById("profileImage").style.display = "block";
    document.getElementById("profileInitial").style.display = "none";
} else {
    document.getElementById("profileImage").style.display = "none";
    document.getElementById("profileInitial").style.display = "block";
}

        alert("Welcome to Wizteria, " + name + "!");

        showPage("dashboard");
        showTab("home");
    } else {
        alert("Registration successful! Please check your email to confirm your account before logging in.");
    }
}
let wizteriaCaptchaToken = null;

function onWizteriaCaptchaSuccess(token) {
    wizteriaCaptchaToken = token;
}

function onWizteriaCaptchaExpired() {
    wizteriaCaptchaToken = null;
}

// REAL ACCOUNT LOGIN


async function demoLogin() {
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    if (!email || !password) {
        alert("Please enter your email and password.");
        return;
    }

    const { data, error } =
        await wizteriaSupabase.auth.signInWithPassword({
            email: email,
            password: password
        });

    if (error) {
        alert(error.message);
        return;
    }

    const { data: suspension, error: suspensionError } =
        await wizteriaSupabase
            .from("user_suspensions")
            .select("reason, suspended_until")
            .eq("user_id", data.user.id)
            .maybeSingle();

    if (suspensionError) {
        await wizteriaSupabase.auth.signOut();
        alert("Unable to verify your account status. Please try again.");
        return;
    }

    if (
        suspension &&
        (
            !suspension.suspended_until ||
            new Date(suspension.suspended_until) > new Date()
        )
    ) {
        await wizteriaSupabase.auth.signOut();
        alert("Your Wizteria account is suspended. Reason: " + suspension.reason);
        return;
    }

    const user = data.user;
    const name = user.user_metadata.full_name || "Wizteria User";
    const username = user.user_metadata.username || user.email;
    const photoUrl = user.user_metadata.profile_photo_url;

    if (photoUrl) {
        document.getElementById("profileImage").src = photoUrl;
        document.getElementById("profileImage").style.display = "block";
        document.getElementById("profileInitial").style.display = "none";
    } else {
        document.getElementById("profileImage").style.display = "none";
        document.getElementById("profileInitial").style.display = "block";
    }

    document.getElementById("profileName").textContent =
        name + " (@" + username + ")";

    document.getElementById("profileUsername").textContent =
        "@" + (user.user_metadata.username || "wizteria_user");

    document.getElementById("profileBio").textContent =
        user.user_metadata.bio || "Welcome to my Wizteria profile!";

    alert("Welcome back to Wizteria, " + name + "!");

    showPage("dashboard");
    showTab("home");

    loadHomeFeed();
    loadFollowCounts();

// Start listening for incoming calls.
listenForWizteriaIncomingCalls().catch(error => {
    console.error(
        "Wizteria incoming-call startup error:",
        error
    );
});

}




// CREATE STATUS


async function createStatus() {

    const content = document
        .getElementById("newStatusContent")
        .value.trim();

    const imageInput = document.getElementById("statusImage");
    const file = imageInput.files[0];

    if (!content && !file) {
        alert("Write something or select an image.");
        return;
    }

    if (file && !file.type.startsWith("image/") &&
        !file.type.startsWith("video/")) {
        alert("Please select an image or video.");
        return;
    }

    // LIMIT VIDEO STATUS TO 60 SECONDS

    if (file && file.type.startsWith("video/")) {

        const video = document.createElement("video");
        video.preload = "metadata";

        const videoUrl = URL.createObjectURL(file);

        const duration = await new Promise(resolve => {

            let finished = false;

            const finish = function (value) {
                if (finished) return;
                finished = true;
                clearTimeout(timeout);
                URL.revokeObjectURL(videoUrl);
                resolve(value);
            };

            const timeout = setTimeout(function () {
                finish(null);
            }, 10000);

            video.onloadedmetadata = function () {
                finish(video.duration);
            };

            video.onerror = function () {
                finish(null);
            };

            video.src = videoUrl;
            video.load();
        });

        if (duration === null || !Number.isFinite(duration)) {
            alert("Unable to read this video. Please try another video.");
            return;
        }

        if (duration > 60) {
            alert("Video is too long. Maximum duration is 60 seconds.");
            return;
        }
    }

    // CHECK LOGGED-IN USER

    const { data: userData, error: userError } =
        await wizteriaSupabase.auth.getUser();

    if (userError || !userData.user) {
        alert("Please log in first.");
        return;
    }

    const userId = userData.user.id;
    let mediaPath = null;

    // UPLOAD MEDIA

    if (file) {

        if (file.size > 20 * 1024 * 1024) {
            alert("File is too large. Maximum size is 20 MB.");
            return;
        }

        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

        mediaPath = userId + "/" + Date.now() + "_" + safeName;

        const { error: uploadError } = await wizteriaSupabase
            .storage
            .from("status-media")
            .upload(mediaPath, file);

        if (uploadError) {
            alert("Media upload failed: " + uploadError.message);
            return;
        }
    }

    // SAVE STATUS

    const { error } = await wizteriaSupabase
        .from("statuses")
        .insert({
            user_id: userId,
            content: content || "",
            media_url: mediaPath,
            media_type: file ? file.type : null
        });

    if (error) {

        if (mediaPath) {
            await wizteriaSupabase
                .storage
                .from("status-media")
                .remove([mediaPath]);
        }

        alert("Unable to share status: " + error.message);
        return;
    }

    document.getElementById("newStatusContent").value = "";
    imageInput.value = "";

    await loadStatuses();

    alert("Your status has been shared successfully!");
}



// LOAD STATUSES


async function loadStatuses() {

    const feed = document.getElementById("statusFeed");

    if (!feed) return;

    feed.textContent = "Loading statuses...";

    const { data: statuses, error } = await wizteriaSupabase
        .from("statuses")
        .select("id, user_id, content, created_at, media_url, media_type")
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false });

    if (error) {
        feed.textContent = "Unable to load statuses: " + error.message;
        return;
    }

    feed.innerHTML = "<h3>Recent Updates</h3>";

    if (!statuses || statuses.length === 0) {
        feed.textContent = "No status updates yet. Be the first to share!";
        return;
    }

    const userIds = [...new Set(statuses.map(status => status.user_id))];

    const { data: profiles, error: profileError } = await wizteriaSupabase
        .from("profiles")
        .select("id, username, full_name")
        .in("id", userIds);

    const profileMap = {};

    if (!profileError && profiles) {
        profiles.forEach(profile => {
            profileMap[profile.id] = profile;
        });
    }

    const { data: authData } = await wizteriaSupabase.auth.getUser();

    const currentUserId = authData.user ? authData.user.id : null;

    // Generate all media links together

    const mediaPaths = statuses
        .filter(status => status.media_url)
        .map(status => status.media_url);

    const signedUrlMap = {};

    if (mediaPaths.length > 0) {

        const { data: signedUrls, error: signedUrlError } =
            await wizteriaSupabase
                .storage
                .from("status-media")
                .createSignedUrls(mediaPaths, 86400);

        if (!signedUrlError && signedUrls) {
            signedUrls.forEach(item => {
                if (item.signedUrl) {
                    signedUrlMap[item.path] = item.signedUrl;
                }
            });
        }
    }

    // Display statuses

    statuses.forEach(status => {

        const profile = profileMap[status.user_id];

        const card = document.createElement("div");
        const author = document.createElement("h4");
        const message = document.createElement("p");
        const date = document.createElement("small");

        author.textContent = profile
            ? "@" + (profile.username || profile.full_name || "user")
            : "Wizteria user";

        message.textContent = status.content;

        date.textContent = new Date(status.created_at).toLocaleString();

        card.appendChild(author);
        card.appendChild(message);

        const mediaUrl = signedUrlMap[status.media_url];

        if (mediaUrl) {

            if (status.media_type &&
                status.media_type.startsWith("video/")) {

                const video = document.createElement("video");

                video.src = mediaUrl;
                video.controls = true;
                video.playsInline = true;

                video.style.width = "100%";
                video.style.maxWidth = "400px";
                video.style.borderRadius = "12px";

                card.appendChild(video);

            } else {

                const image = document.createElement("img");

                image.src = mediaUrl;
                image.alt = "Status image";

                image.style.width = "100%";
                image.style.maxWidth = "400px";
                image.style.borderRadius = "12px";

                card.appendChild(image);
            }
        }

        card.appendChild(date);

        if (status.user_id === currentUserId) {

            const deleteButton = document.createElement("button");

            deleteButton.textContent = "Delete Status";


deleteButton.onclick = async function () {

    if (!confirm("Are you sure you want to delete this status?")) {
        return;
    }

    // DELETE IMAGE OR VIDEO FROM STORAGE FIRST

    if (status.media_url) {

        const { error: mediaError } = await wizteriaSupabase
            .storage
            .from("status-media")
            .remove([status.media_url]);

        if (mediaError) {
            alert("Unable to delete status media: " + mediaError.message);
            return;
        }
    }

    // DELETE STATUS FROM DATABASE

    const { error } = await wizteriaSupabase
        .from("statuses")
        .delete()
        .eq("id", status.id);

    if (error) {
        alert("Unable to delete status: " + error.message);
        return;
    }

    alert("Status deleted successfully!");

    await loadStatuses();
};


            card.appendChild(deleteButton);
        }

        feed.appendChild(card);
    });
}

// LIKE POSTS

function likePost(button) {
    if (button.textContent.includes("Like")) {
        button.textContent = "♥ Liked";
    } else {
        button.textContent = "♡ Like";
    }
}


// LOGOUT


async function logout() {
    const { error } = await wizteriaSupabase.auth.signOut();

    if (error) {
        alert(error.message);
        return;
    }

    // Clear previous account's search information
    const searchInput = document.getElementById("contactSearch");
    const searchResults = document.getElementById("contactSearchResults");

    if (searchInput) {
        searchInput.value = "";
    }

    if (searchResults) {
        searchResults.replaceChildren();
    }

    // Clear contact lists from the previous session
    const containers = [
        "myContactsList",
        "incomingContactRequests",
        "outgoingContactRequests",
        "blockedUsersList"
    ];

    containers.forEach(id => {
        const element = document.getElementById(id);
        if (element) element.replaceChildren();
    });

    showPage("welcome");
}


console.log("Wizteria Supabase client initialized!");
// WIZTERIA EDIT PROFILE

async function editProfile() {

    const { data: userData, error: userError } =
        await wizteriaSupabase.auth.getUser();

    if (userError || !userData.user) {
        alert("Please log in before editing your profile.");
        return;
    }

    const currentUsername =
        document.getElementById("profileUsername").textContent.replace("@", "");

    const currentBio =
        document.getElementById("profileBio").textContent;

    const newUsername = prompt("Enter your new username:", currentUsername);

    if (newUsername === null || !newUsername.trim()) {
        return;
    }

    const newBio = prompt("Write your new biography:", currentBio);

    if (newBio === null) {
        return;
    }

    const { error } = await wizteriaSupabase.auth.updateUser({
        data: {
            username: newUsername.trim(),
            bio: newBio.trim()
        }
    });

    if (error) {
        alert(error.message);
        return;
    }
const { error: profileError } = await wizteriaSupabase
    .from("profiles")
    .update({
        username: newUsername.trim(),
        bio: newBio.trim()
    })
    .eq("id", userData.user.id);

if (profileError) {
    alert("Your public profile could not be updated: " + profileError.message);
    return;
}
    document.getElementById("profileUsername").textContent =
        "@" + newUsername.trim();

    document.getElementById("profileBio").textContent =
        newBio.trim();

    alert("Your Wizteria profile has been updated!");
}
// WIZTERIA PROFILE PHOTO UPLOAD

async function uploadProfilePhoto(event) {

    const file = event.target.files[0];

    if (!file) return;

    const { data: userData, error: userError } =
        await wizteriaSupabase.auth.getUser();

    if (userError || !userData.user) {
        alert("Please log in first.");
        return;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        alert("Please choose a JPG, PNG or WebP image.");
        return;
    }

    if (file.size > 2 * 1024 * 1024) {
        alert("Your picture must be smaller than 2 MB.");
        return;
    }

    const user = userData.user;

    const extension = file.name.split(".").pop().toLowerCase();

    const filePath = user.id + "/" + Date.now() + "." + extension;

    const { error: uploadError } =
        await wizteriaSupabase.storage
            .from("profile-photos")
            .upload(filePath, file);

    if (uploadError) {
        alert(uploadError.message);
        return;
    }

    const { data: publicData } =
        wizteriaSupabase.storage
            .from("profile-photos")
            .getPublicUrl(filePath);

    const photoUrl = publicData.publicUrl;

    const { error: updateError } =
        await wizteriaSupabase.auth.updateUser({
            data: {
                profile_photo_url: photoUrl
            }
        });

    if (updateError) {
        alert(updateError.message);
        return;
    }
const { error: publicPhotoError } = await wizteriaSupabase
    .from("profiles")
    .update({
        profile_photo_url: photoUrl
    })
    .eq("id", user.id);

if (publicPhotoError) {
    alert("Photo uploaded, but public profile update failed: " + publicPhotoError.message);
    return;
}
    document.getElementById("profileImage").src = photoUrl;
    document.getElementById("profileImage").style.display = "block";
    document.getElementById("profileInitial").style.display = "none";

alert("Your Wizteria profile has been uploaded!");
}
// WIZTERIA FIND PEOPLE

async function searchPeople() {
    const searchTerm = document.getElementById("peopleSearch").value.trim();
    const results = document.getElementById("peopleResults");

    if (!searchTerm) {
        alert("Please enter a username to search.");
        return;
    }

    const { data: userData, error: userError } =
        await wizteriaSupabase.auth.getUser();

    if (userError || !userData.user) {
        alert("Please log in first.");
        return;
    }

    const { data: people, error } = await wizteriaSupabase
        .from("profiles")
        .select("id, username, full_name, bio, profile_photo_url")
        .ilike("username", "%" + searchTerm + "%")
        .neq("id", userData.user.id)
        .limit(20);

    if (error) {
        alert(error.message);
        return;
    }

    results.replaceChildren();

    if (!people || people.length === 0) {
        results.textContent = "No Wizteria users found.";
        return;
    }

people.forEach(async person => {
        const card = document.createElement("div");
        card.className = "person-card";

        if (person.profile_photo_url) {
            const photo = document.createElement("img");
            photo.src = person.profile_photo_url;
            photo.alt = "Profile picture";
            photo.style.width = "60px";
            photo.style.height = "60px";
            photo.style.borderRadius = "50%";
            card.appendChild(photo);
        }

        const username = document.createElement("h3");
        username.textContent = "@" + (person.username || "Wizteria User");

        const bio = document.createElement("p");
        bio.textContent = person.bio || "No biography yet.";

        card.appendChild(username);
        card.appendChild(bio);
const { data: followData } = await wizteriaSupabase
    .from("follows")
    .select("following_id")
    .eq("follower_id", userData.user.id)
    .eq("following_id", person.id)
    .maybeSingle();

const followButton = document.createElement("button");

const isFollowing = !!followData;

followButton.textContent = isFollowing ? "Unfollow" : "Follow";

followButton.onclick = () => {
    if (isFollowing) {
        unfollowUser(person.id, followButton);
    } else {
        followUser(person.id, followButton);
    }
};
card.appendChild(followButton);
const reportButton = document.createElement("button");
reportButton.textContent = "🚩 Report Account";

reportButton.onclick = async () => {
const reasonChoice = prompt(
    "Why are you reporting this account?\n\n1. Fake account\n2. Impersonation\n3. Spam\n4. Harassment\n5. Other"
);

if (!reasonChoice) return;

const reasons = {
    "1": "Fake account",
    "2": "Impersonation",
    "3": "Spam",
    "4": "Harassment",
    "5": "Other"
};

const reason = reasons[reasonChoice.trim()];

if (!reason) {
    alert("Please enter a valid number from 1 to 5.");
    return;
}

    const details = prompt("Provide any additional details (optional):");

    const { error: reportError } = await wizteriaSupabase
        .from("account_reports")
        .insert({
            reporter_id: userData.user.id,
            reported_user_id: person.id,
            reason: reason,
            details: details || null
        });

    if (reportError) {
        alert(reportError.message);
        return;
    }

    alert("Thank you. Your account report has been submitted.");
};

card.appendChild(reportButton);
        results.appendChild(card);
    });
}
async function searchContacts() {

    const searchTerm = document.getElementById("contactSearch").value.trim();
    const results = document.getElementById("contactSearchResults");

    if (!searchTerm) {
        alert("Enter a username to search.");
        return;
    }

    const { data: userData, error: userError } =
        await wizteriaSupabase.auth.getUser();

    if (userError || !userData.user) {
        alert("Please log in first.");
        return;
    }

    const { data: people, error } = await wizteriaSupabase
        .from("profiles")
        .select("id, username, full_name, bio, profile_photo_url")
        .ilike("username", "%" + searchTerm + "%")
        .neq("id", userData.user.id)
        .limit(20);

    if (error) {
        results.textContent = error.message;
        return;
    }

    results.replaceChildren();

    if (!people || people.length === 0) {
        results.textContent = "No Wizteria users found.";
        return;
    }

    for (const person of people) {

        const card = document.createElement("div");
        card.className = "person-card";

        const username = document.createElement("h3");
        username.textContent = "@" + person.username;

        const bio = document.createElement("p");
        bio.textContent = person.bio || "No biography yet.";

        const button = document.createElement("button");

        const { data: existing } = await wizteriaSupabase
            .from("contacts")
            .select("id, requester_id, recipient_id, status")
            .or(
                `and(requester_id.eq.${userData.user.id},recipient_id.eq.${person.id}),and(requester_id.eq.${person.id},recipient_id.eq.${userData.user.id})`
            )
            .maybeSingle();

        if (existing && existing.status === "accepted") {

            button.textContent = "Already Contacts";
            button.disabled = true;

        } else if (existing && existing.requester_id === userData.user.id) {

            button.textContent = "Request Sent";
            button.disabled = true;

        } else if (existing) {

            button.textContent = "They Sent You a Request";
            button.disabled = true;

        } else {

            button.textContent = "Add Contact";

            button.onclick = async () => {

                button.disabled = true;
                button.textContent = "Sending...";

                const { error: requestError } = await wizteriaSupabase
                    .from("contacts")
                    .insert({
                        requester_id: userData.user.id,
                        recipient_id: person.id
                    });

                if (requestError) {
                    button.disabled = false;
                    button.textContent = "Add Contact";
                    alert(requestError.message);
                    return;
                }

                button.textContent = "Request Sent";
                alert("Contact request sent!");
            };
        }

const blockButton = document.createElement("button");
blockButton.textContent = "Block User";

const { data: existingBlock, error: checkError } =
    await wizteriaSupabase
        .from("user_blocks")
        .select("id")
        .eq("blocker_id", userData.user.id)
        .eq("blocked_id", person.id)
        .maybeSingle();

if (existingBlock) {
    blockButton.textContent = "Already Blocked";
    blockButton.disabled = true;
}

blockButton.onclick = async () => {

    const confirmed = confirm(
        "Are you sure you want to block @" + person.username + "?"
    );

    if (!confirmed) return;

    blockButton.disabled = true;
    blockButton.textContent = "Blocking...";

    const { error: blockError } = await wizteriaSupabase
        .from("user_blocks")
        .insert({
            blocker_id: userData.user.id,
            blocked_id: person.id
        });

    if (blockError) {
        alert("Could not block user: " + blockError.message);
        blockButton.disabled = false;
        blockButton.textContent = "Block User";
        return;
    }

    blockButton.textContent = "Blocked";
    alert("User blocked successfully.");

    await loadBlockedUsers();
};

card.appendChild(username);
card.appendChild(bio);
card.appendChild(button);
card.appendChild(blockButton);

        results.appendChild(card);
    }
}
async function loadIncomingContactRequests() {

    const container = document.getElementById("incomingContactRequests");

    if (!container) return;

    container.textContent = "Loading requests...";

    const { data: userData } = await wizteriaSupabase.auth.getUser();

    if (!userData.user) {
        container.textContent = "Please log in.";
        return;
    }

    const { data: requests, error } = await wizteriaSupabase
        .from("contacts")
        .select("id, requester_id, created_at")
        .eq("recipient_id", userData.user.id)
        .eq("status", "pending");

    if (error) {
        container.textContent = error.message;
        return;
    }

    container.replaceChildren();

    if (!requests || requests.length === 0) {
        container.textContent = "No incoming contact requests.";
        return;
    }

    for (const request of requests) {

        const { data: person } = await wizteriaSupabase
            .from("profiles")
            .select("username")
            .eq("id", request.requester_id)
            .maybeSingle();

        const card = document.createElement("div");
        const name = document.createElement("p");

        name.textContent = "@" + (person?.username || "Wizteria User");

        const acceptButton = document.createElement("button");
        acceptButton.textContent = "Accept";

        acceptButton.onclick = async () => {

            const { error: acceptError } = await wizteriaSupabase
                .from("contacts")
                .update({
                    status: "accepted",
                    updated_at: new Date().toISOString()
                })
                .eq("id", request.id);

            if (acceptError) {
                alert(acceptError.message);
                return;
            }

            alert("Contact request accepted!");
            loadIncomingContactRequests();
            loadMyContacts();
        };

        const rejectButton = document.createElement("button");
        rejectButton.textContent = "Reject";

        rejectButton.onclick = async () => {

            const { error: rejectError } = await wizteriaSupabase
                .from("contacts")
                .delete()
                .eq("id", request.id);

            if (rejectError) {
                alert(rejectError.message);
                return;
            }

            alert("Contact request rejected.");
            loadIncomingContactRequests();
        };

        card.appendChild(name);
        card.appendChild(acceptButton);
        card.appendChild(rejectButton);

        container.appendChild(card);
    }
}
async function loadOutgoingContactRequests() {

    const container = document.getElementById("outgoingContactRequests");

    if (!container) return;

    container.textContent = "Loading sent requests...";

    const { data: userData } = await wizteriaSupabase.auth.getUser();

    if (!userData.user) {
        container.textContent = "Please log in.";
        return;
    }

    const { data: requests, error } = await wizteriaSupabase
        .from("contacts")
        .select("id, recipient_id, created_at")
        .eq("requester_id", userData.user.id)
        .eq("status", "pending");

    if (error) {
        container.textContent = error.message;
        return;
    }

    container.replaceChildren();

    if (!requests || requests.length === 0) {
        container.textContent = "No sent contact requests.";
        return;
    }

    for (const request of requests) {

        const { data: person } = await wizteriaSupabase
            .from("profiles")
            .select("username")
            .eq("id", request.recipient_id)
            .maybeSingle();

        const card = document.createElement("div");
        const name = document.createElement("p");

        name.textContent = "@" + (person?.username || "Wizteria User");

        const cancelButton = document.createElement("button");
        cancelButton.textContent = "Cancel Request";

        cancelButton.onclick = async () => {

            const { error: cancelError } = await wizteriaSupabase
                .from("contacts")
                .delete()
                .eq("id", request.id);

            if (cancelError) {
                alert(cancelError.message);
                return;
            }

            alert("Contact request cancelled.");
            loadOutgoingContactRequests();
        };

        card.appendChild(name);
        card.appendChild(cancelButton);

        container.appendChild(card);
    }
}
async function loadMyContacts() {

    const container = document.getElementById("myContactsList");

    if (!container) return;

    container.textContent = "Loading contacts...";

    const { data: userData } = await wizteriaSupabase.auth.getUser();

    if (!userData.user) {
        container.textContent = "Please log in.";
        return;
    }

    const userId = userData.user.id;

    const { data: contacts, error } = await wizteriaSupabase
        .from("contacts")
        .select("id, requester_id, recipient_id")
        .eq("status", "accepted")
        .or(`requester_id.eq.${userId},recipient_id.eq.${userId}`);

    if (error) {
        container.textContent = error.message;
        return;
    }

    container.replaceChildren();

    if (!contacts || contacts.length === 0) {
        container.textContent = "You haven't added any contacts yet.";
        return;
    }

    for (const contact of contacts) {

        const otherUserId =
            contact.requester_id === userId
                ? contact.recipient_id
                : contact.requester_id;

        const { data: person, error: profileError } = await wizteriaSupabase
            .from("profiles")
            .select("username, full_name, bio")
            .eq("id", otherUserId)
            .maybeSingle();

        const card = document.createElement("div");
        card.className = "person-card";

        const name = document.createElement("h3");
        name.textContent = "@" + (person?.username || "Wizteria User");

        const fullName = document.createElement("p");
        fullName.textContent = person?.full_name || "";

        const removeButton = document.createElement("button");
        removeButton.textContent = "Remove Contact";

        removeButton.onclick = async () => {

            if (!confirm("Are you sure you want to remove this contact?")) {
                return;
            }

            const { error: removeError } = await wizteriaSupabase
                .from("contacts")
                .delete()
                .eq("id", contact.id);

            if (removeError) {
                alert(removeError.message);
                return;
            }

            alert("Contact removed successfully.");
            loadMyContacts();
        };

        card.appendChild(name);
        card.appendChild(fullName);
        card.appendChild(removeButton);

        container.appendChild(card);
    }
}

async function loadStatusPrivacyContacts() {

    const container = document.getElementById("statusPrivacyContacts");
    const mode = document.getElementById("statusPrivacyMode")?.value;

    if (!container) return;

    container.replaceChildren();

    if (mode === "contacts") {
        container.textContent =
            "All your accepted contacts can view your Status.";
        return;
    }

    container.textContent = "Loading contacts...";

    const { data: userData } =
        await wizteriaSupabase.auth.getUser();

    if (!userData.user) {
        container.textContent = "Please log in.";
        return;
    }

    const userId = userData.user.id;
container.textContent = "Checking saved privacy settings...";
const { data: privacySettings, error: privacyError } =
    await wizteriaSupabase
        .from("status_privacy")
        .select("excluded_users, selected_users")
        .eq("user_id", userId)
        .maybeSingle();

if (privacyError) {
    container.textContent = privacyError.message;
    return;
}

const savedUsers =
    mode === "exclude_selected"
        ? (privacySettings?.excluded_users || [])
        : (privacySettings?.selected_users || []);
container.textContent = "Loading your accepted contacts...";
    const { data: contacts, error } = await wizteriaSupabase
        .from("contacts")
        .select("requester_id, recipient_id")
        .eq("status", "accepted")
        .or(`requester_id.eq.${userId},recipient_id.eq.${userId}`);

    if (error) {
        container.textContent = error.message;
        return;
    }

    container.replaceChildren();

    if (!contacts || contacts.length === 0) {
        container.textContent = "You have no accepted contacts yet.";
        return;
    }

    const heading = document.createElement("p");

    heading.textContent =
        mode === "exclude_selected"
            ? "Select contacts who should NOT see your Status:"
            : "Select contacts who CAN see your Status:";

    container.appendChild(heading);

    for (const contact of contacts) {

        const otherUserId =
            contact.requester_id === userId
                ? contact.recipient_id
                : contact.requester_id;

        const { data: person } = await wizteriaSupabase
            .from("profiles")
            .select("username, full_name")
            .eq("id", otherUserId)
            .maybeSingle();

        const label = document.createElement("label");
        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";
        checkbox.value = otherUserId;
checkbox.checked = savedUsers.includes(otherUserId);
        checkbox.className = "status-privacy-contact";

        label.appendChild(checkbox);
        label.append(
            " @" + (person?.username || "Wizteria User")
        );

        container.appendChild(label);
        container.appendChild(document.createElement("br"));
    }
}

// WIZTERIA FOLLOW SYSTEM

async function followUser(personId, button) {
    const { data: userData, error: userError } =
        await wizteriaSupabase.auth.getUser();

    if (userError || !userData.user) {
        alert("Please log in first.");
        return;
    }

    const { error } = await wizteriaSupabase
        .from("follows")
        .insert({
            follower_id: userData.user.id,
            following_id: personId
        });

    if (error) {
        alert(error.message);
        return;
    }

const { error: notificationError } = await wizteriaSupabase
    .from("notifications")
    .insert({
        recipient_id: personId,
        actor_id: userData.user.id,
        notification_type: "follow",
message: `${userData.user.user_metadata.username || "Someone"} started following you`
    });

if (notificationError) {
    alert("Follow succeeded, but notification failed: " + notificationError.message);
}
    button.textContent = "Unfollow";
    button.onclick = () => unfollowUser(personId, button);

    alert("You are now following this person!");
}

async function unfollowUser(personId, button) {
    const { data: userData, error: userError } =
        await wizteriaSupabase.auth.getUser();

    if (userError || !userData.user) {
        alert("Please log in first.");
        return;
    }

    const { error } = await wizteriaSupabase
        .from("follows")
        .delete()
        .eq("follower_id", userData.user.id)
        .eq("following_id", personId);

    if (error) {
        alert(error.message);
        return;
    }

    button.textContent = "Follow";
    button.onclick = () => followUser(personId, button);

    alert("You have unfollowed this person.");
}
// WIZTERIA FOLLOWER COUNTS

async function loadFollowCounts() {
    const { data: userData, error: userError } =
        await wizteriaSupabase.auth.getUser();

    if (userError || !userData.user) {
        return;
    }

    const { data, error } = await wizteriaSupabase
        .rpc("get_follow_counts", {
            user_id: userData.user.id
        });

    if (error) {
        alert("Could not load follow counts: " + error.message);
        return;
    }

    if (data && data.length > 0) {
        document.getElementById("followersCount").textContent =
            data[0].followers_count + " Followers";

        document.getElementById("followingCount").textContent =
            data[0].following_count + " Following";
    }
}

// WIZTERIA POSTS COUNT

async function loadPostsCount() {
    const { data: userData, error: userError } =
        await wizteriaSupabase.auth.getUser();

    if (userError || !userData.user) {
        return;
    }

    const { count, error } = await wizteriaSupabase
        .from("posts")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userData.user.id);

    if (error) {
        alert("Could not load posts count: " + error.message);
        return;
    }

    document.querySelector(".profile-stats span").textContent =
        (count || 0) + " Posts";
}

// WIZTERIA CREATE POST

async function createPost() {
    const content = document.getElementById("newPostContent").value.trim();

    if (!content) {
        alert("Please write something before publishing.");
        return;
    }

    const { data: userData, error: userError } =
        await wizteriaSupabase.auth.getUser();

    if (userError || !userData.user) {
        alert("Please log in first.");
        return;
    }

    const { error } = await wizteriaSupabase
        .from("posts")
        .insert({
            user_id: userData.user.id,
            content: content
        });

    if (error) {
        alert(error.message);
        return;
    }

    document.getElementById("newPostContent").value = "";

    alert("Your post has been published!");

    loadPostsCount();
}
// WIZTERIA LOAD HOME FEED

async function loadHomeFeed() {
    const { data, error } = await wizteriaSupabase
        .from("posts")
        .select("id, user_id, content, created_at")
        .order("created_at", { ascending: false })
.limit(50);

    if (error) {
        alert("Could not load posts: " + error.message);
        return;
    }

    const home = document.getElementById("home");
    let feed = document.getElementById("postsFeed");

    if (!feed) {
        feed = document.createElement("div");
        feed.id = "postsFeed";
        home.appendChild(feed);
    }

    feed.replaceChildren();
const { data: currentUser } =
    await wizteriaSupabase.auth.getUser();

const { data: blocks, error: blocksError } =
    await wizteriaSupabase
        .from("user_blocks")
        .select("blocker_id, blocked_id")
        .or(
            `blocker_id.eq.${currentUser.user.id},blocked_id.eq.${currentUser.user.id}`
        );

if (blocksError) {
    alert("Could not check blocked users: " + blocksError.message);
    return;
}

const blockedUserIds = new Set(
    (blocks || []).map(block =>
        block.blocker_id === currentUser.user.id
            ? block.blocked_id
            : block.blocker_id
    )
);

const visiblePosts = data.filter(
    post => !blockedUserIds.has(post.user_id)
);

data.splice(0, data.length, ...visiblePosts);

const userIds = [...new Set(data.map(post => post.user_id))];

const { data: profiles } = await wizteriaSupabase
    .from("profiles")
    .select("id, username, profile_photo_url")
    .in("id", userIds);

const profileMap = new Map(
    (profiles || []).map(profile => [profile.id, profile])
);
const userData = currentUser;
const postIds = data.map(post => post.id);
const { data: allReactions } = await wizteriaSupabase
    .from("post_reactions")
    .select("post_id, reaction_type")
    .in("post_id", postIds);

const reactionsByPost = {};

(data || []).forEach(post => {
    reactionsByPost[post.id] = {
        love: 0,
        laugh: 0,
        wow: 0,
        sad: 0,
        fire: 0,
        inspired: 0
    };
});

(allReactions || []).forEach(reaction => {
    if (reactionsByPost[reaction.post_id]) {
        reactionsByPost[reaction.post_id][reaction.reaction_type]++;
    }
});
const { data: likedRows } = await wizteriaSupabase
    .from("post_likes")
    .select("post_id")
    .eq("user_id", userData.user.id)
    .in("post_id", postIds);
const { data: blockedLikeTest, error: blockedLikeError } =
    await wizteriaSupabase
        .from("post_likes")
        .select("user_id")
        .eq("post_id", 1)
        .eq("user_id", "c88adc19-971b-4722-94fd-e672de38f9ec");

console.log("Blocked like test:", {
    error: blockedLikeError,
    visibleLikes: blockedLikeTest?.length
});
const likedPostIds = new Set(
    (likedRows || []).map(like => like.post_id)
);
    for (const post of data) {
const profile = profileMap.get(post.user_id);

        const card = document.createElement("div");

card.id = "post-" + post.id;
        card.className = "post";

        if (profile && profile.profile_photo_url) {
            const photo = document.createElement("img");
            photo.src = profile.profile_photo_url;
            photo.alt = "Creator profile picture";
            photo.style.width = "45px";
            photo.style.height = "45px";
            photo.style.borderRadius = "50%";
            card.appendChild(photo);
        }

        const username = document.createElement("h3");
        username.textContent = "@" +
            (profile?.username || "Wizteria User");

        const content = document.createElement("p");
        content.textContent = post.content;

        const date = document.createElement("small");
        date.textContent = new Date(post.created_at).toLocaleString();

        card.appendChild(username);
        card.appendChild(content);
        card.appendChild(date);
// EDIT OWN POST
if (post.user_id === userData.user.id) {
    const editPostButton = document.createElement("button");
    editPostButton.textContent = "Edit Post";

    editPostButton.onclick = async () => {
        const newContent = prompt(
            "Edit your post:",
            post.content
        );

        if (newContent === null) return;

        if (!newContent.trim()) {
            alert("Post cannot be empty.");
            return;
        }

        const { error } = await wizteriaSupabase
            .from("posts")
            .update({ content: newContent.trim() })
            .eq("id", post.id)
            .eq("user_id", userData.user.id);

        if (error) {
            alert("Could not edit post: " + error.message);
            return;
        }

        content.textContent = newContent.trim();
        post.content = newContent.trim();

        alert("Post updated successfully!");
    };

    card.appendChild(editPostButton);
}
// DELETE OWN POST
if (post.user_id === userData.user.id) {
    const deletePostButton = document.createElement("button");

    deletePostButton.textContent = "Delete Post";
    deletePostButton.style.backgroundColor = "red";
    deletePostButton.style.color = "white";

    deletePostButton.onclick = async () => {
        const confirmed = confirm(
            "Are you sure you want to delete this post?"
        );

        if (!confirmed) return;

        const { error } = await wizteriaSupabase
            .from("posts")
            .delete()
            .eq("id", post.id)
            .eq("user_id", userData.user.id);

        if (error) {
            alert("Could not delete post: " + error.message);
            return;
        }

        card.remove();
        alert("Post deleted successfully!");
    };

    card.appendChild(deletePostButton);
}

const existingLike = likedPostIds.has(post.id);

const likeButton = document.createElement("button");

likeButton.textContent = existingLike ? "♥ Liked" : "♡ Like";

likeButton.onclick = () => toggleLike(post.id, likeButton);

card.appendChild(likeButton);
// REACTION OPTIONS
const reactionSelect = document.createElement("select");

reactionSelect.innerHTML = `
    <option value="love">❤️ Love</option>
    <option value="laugh">😂 Laugh</option>
    <option value="wow">😮 Wow</option>
    <option value="sad">😢 Sad</option>
    <option value="fire">🔥 Fire</option>
    <option value="inspired">🚀 Inspired</option>
`;

const reactionButton = document.createElement("button");
reactionButton.textContent = "React";

reactionButton.onclick = () =>
    setPostReaction(post.id, reactionSelect.value);

card.appendChild(reactionSelect);
card.appendChild(reactionButton);

// REACTION COUNTS
const reactionCounts = reactionsByPost[post.id];

const reactionSummary = document.createElement("p");

reactionSummary.textContent =
    `❤️ ${reactionCounts.love} ` +
    `😂 ${reactionCounts.laugh} ` +
    `😮 ${reactionCounts.wow} ` +
    `😢 ${reactionCounts.sad} ` +
    `🔥 ${reactionCounts.fire} ` +
    `🚀 ${reactionCounts.inspired}`;

card.appendChild(reactionSummary);
const commentInput = document.createElement("input");
commentInput.placeholder = "Write a comment...";

const commentButton = document.createElement("button");
commentButton.textContent = "Comment";

const commentsContainer = document.createElement("div");

commentButton.onclick = () =>
    addComment(post.id, commentInput, commentsContainer);

card.appendChild(commentInput);
card.appendChild(commentButton);
card.appendChild(commentsContainer);

const loadCommentsButton = document.createElement("button");
loadCommentsButton.textContent = "Load comments";

loadCommentsButton.onclick = () =>
    loadComments(post.id, commentsContainer);

card.appendChild(loadCommentsButton);
        feed.appendChild(card);
    }
}
// WIZTERIA LIKE SYSTEM

async function toggleLike(postId, button, countElement) {
    const { data: userData, error: userError } =
        await wizteriaSupabase.auth.getUser();

    if (userError || !userData.user) {
        alert("Please log in first.");
        return;
    }

    const userId = userData.user.id;

    const { data: existingLike, error: checkError } =
        await wizteriaSupabase
            .from("post_likes")
            .select("post_id")
            .eq("post_id", postId)
            .eq("user_id", userId)
            .maybeSingle();

    if (checkError) {
        alert(checkError.message);
        return;
    }

    if (existingLike) {
        const { error } = await wizteriaSupabase
            .from("post_likes")
            .delete()
            .eq("post_id", postId)
            .eq("user_id", userId);

        if (error) {
            alert(error.message);
            return;
        }

        button.textContent = "♡ Like";
    } else {
        const { error } = await wizteriaSupabase
            .from("post_likes")
            .insert({
                post_id: postId,
                user_id: userId
            });

        if (error) {
            alert(error.message);
            return;
        }

        button.textContent = "♥ Liked";
const { data: postOwner, error: ownerError } =
    await wizteriaSupabase
        .from("posts")
        .select("user_id")
        .eq("id", postId)
        .single();

if (!ownerError && postOwner && postOwner.user_id !== userId) {
    await wizteriaSupabase
        .from("notifications")
        .insert({
            recipient_id: postOwner.user_id,
            actor_id: userId,
            notification_type: "like",
            post_id: postId,
            message: "liked your post ❤️"
        });
}
    }

    
}

// WIZTERIA COMMENT SYSTEM

async function addComment(postId, input, commentsContainer) {
    const content = input.value.trim();

    if (!content) {
        alert("Please write a comment first.");
        return;
    }

    const { data: userData, error: userError } =
        await wizteriaSupabase.auth.getUser();

    if (userError || !userData.user) {
        alert("Please log in first.");
        return;
    }

    const { error } = await wizteriaSupabase
        .from("comments")
        .insert({
            post_id: postId,
            user_id: userData.user.id,
            content: content
        });

    if (error) {
        alert(error.message);
        return;
    }
const { data: postOwner, error: ownerError } =
    await wizteriaSupabase
        .from("posts")
        .select("user_id")
        .eq("id", postId)
        .single();

if (!ownerError && postOwner && postOwner.user_id !== userData.user.id) {
    await wizteriaSupabase
        .from("notifications")
        .insert({
            recipient_id: postOwner.user_id,
            actor_id: userData.user.id,
            notification_type: "comment",
            post_id: postId,
            message: "commented on your post 💬"
        });
}
    input.value = "";

    alert("Your comment has been published!");

    await loadComments(postId, commentsContainer);
}

async function loadComments(postId, commentsContainer) {
    const { data, error } = await wizteriaSupabase
        .from("comments")
        .select("id, user_id, parent_comment_id, content, created_at")
        .eq("post_id", postId)
        .order("created_at", { ascending: true });

    if (error) {
        alert(error.message);
        return;
    }
const userIds = [...new Set(data.map(comment => comment.user_id))];

const { data: profiles, error: profilesError } =
    await wizteriaSupabase
        .from("profiles")
        .select("id, username")
        .in("id", userIds);

if (profilesError) {
    alert("Could not load usernames: " + profilesError.message);
    return;
}

const profilesById = {};

profiles.forEach(profile => {
    profilesById[profile.id] = profile.username;
});
const { data: currentUserData } =
    await wizteriaSupabase.auth.getUser();

const currentUserId = currentUserData.user.id;

const commentIds = data.map(comment => comment.id);

const { data: savedLikes, error: likesError } =
    await wizteriaSupabase
        .from("comment_likes")
        .select("comment_id, user_id")
.in("comment_id", commentIds);

if (likesError) {
    alert(likesError.message);
    return;
}

const likeCounts = {};
const likedCommentIds = new Set();

savedLikes.forEach(like => {
    likeCounts[like.comment_id] =
        (likeCounts[like.comment_id] || 0) + 1;

    if (like.user_id === currentUserId) {
        likedCommentIds.add(like.comment_id);
    }
});
    commentsContainer.replaceChildren();

    const parentComments = data.filter(
        comment => comment.parent_comment_id === null
    );

    if (parentComments.length === 0) {
        return;
    }

    const parentIds = parentComments.map(comment => comment.id);

    const { data: replies, error: repliesError } =
        await wizteriaSupabase
            .from("comments")
.select("id, user_id, content, parent_comment_id")
            .in("parent_comment_id", parentIds)
            .order("created_at", { ascending: true });

    if (repliesError) {
        alert(repliesError.message);
        return;
    }

    const repliesByParent = {};

    replies.forEach(reply => {
        if (!repliesByParent[reply.parent_comment_id]) {
            repliesByParent[reply.parent_comment_id] = [];
        }

        repliesByParent[reply.parent_comment_id].push(reply);
    });

    parentComments.forEach(comment => {
        const commentBox = document.createElement("p");
commentBox.textContent =
    (profilesById[comment.user_id] || "User") + ": " + comment.content;
commentsContainer.appendChild(commentBox);
const reportCommentButton = document.createElement("button");
reportCommentButton.textContent = "Report";

reportCommentButton.onclick = () =>
    reportComment(comment.id);

commentsContainer.appendChild(reportCommentButton);

if (comment.user_id === currentUserId) {
    const editCommentButton = document.createElement("button");
    editCommentButton.textContent = "Edit";

    editCommentButton.onclick = () =>
        editComment(comment.id, comment.content, postId, commentsContainer);

    commentsContainer.appendChild(editCommentButton);
}

const deleteCommentButton = document.createElement("button");
deleteCommentButton.textContent = "Delete";

if (comment.user_id === currentUserId) {
    deleteCommentButton.onclick = () =>
        deleteComment(comment.id, postId, commentsContainer);

    commentsContainer.appendChild(deleteCommentButton);
}
const commentLikeButton = document.createElement("button");

commentLikeButton.textContent =
    likedCommentIds.has(comment.id) ? "Liked ❤️" : "Like";

const commentLikeCount = document.createElement("span");
commentLikeCount.textContent = likeCounts[comment.id] || 0;

commentLikeButton.onclick = () =>
    toggleCommentLike(
        comment.id,
        commentLikeButton,
        commentLikeCount
    );

commentsContainer.appendChild(commentLikeButton);
commentsContainer.appendChild(commentLikeCount);
        

        const replyButton = document.createElement("button");
        replyButton.textContent = "Reply";

        const replyInput = document.createElement("input");
        replyInput.placeholder = "Write a reply...";

        replyButton.onclick = () =>
            addReply(
                postId,
                comment.id,
                comment.user_id,
                replyInput,
                commentsContainer
            );

        commentsContainer.appendChild(replyButton);
        commentsContainer.appendChild(replyInput);

        (repliesByParent[comment.id] || []).forEach(reply => {
            const replyBox = document.createElement("p");
replyBox.textContent =
    "↳ " + (profilesById[reply.user_id] || "User") + ": " + reply.content;
const replyLikeButton = document.createElement("button");

replyLikeButton.textContent =
    likedCommentIds.has(reply.id) ? "Liked ❤️" : "Like";

const replyLikeCount = document.createElement("span");
replyLikeCount.textContent = likeCounts[reply.id] || 0;

replyLikeButton.onclick = () =>
    toggleCommentLike(
        reply.id,
        replyLikeButton,
        replyLikeCount
    );

commentsContainer.appendChild(replyBox);
const deleteReplyButton = document.createElement("button");
deleteReplyButton.textContent = "Delete";

if (reply.user_id === currentUserId) {
    deleteReplyButton.onclick = () =>
        deleteComment(reply.id, postId, commentsContainer);

    commentsContainer.appendChild(deleteReplyButton);
}
commentsContainer.appendChild(replyLikeButton);
commentsContainer.appendChild(replyLikeCount);
    
            replyBox.style.marginLeft = "25px";
            commentsContainer.appendChild(replyBox);
        });
    });
}
// WIZTERIA POST REACTIONS

async function setPostReaction(postId, reactionType) {
    const { data: userData, error: userError } =
        await wizteriaSupabase.auth.getUser();

    if (userError || !userData.user) {
        alert("Please log in first.");
        return;
    }

    const { error } = await wizteriaSupabase
        .from("post_reactions")
        .upsert({
            post_id: postId,
            user_id: userData.user.id,
            reaction_type: reactionType
        }, {
            onConflict: "post_id,user_id"
        });

    if (error) {
        alert("Reaction failed: " + error.message);
        return;
    }

    alert("Your reaction has been added! 💜");
    await loadHomeFeed();
}
// WIZTERIA NOTIFICATION SYSTEM


async function loadNotifications() {
    const { data: userData, error: userError } =
        await wizteriaSupabase.auth.getUser();

    if (userError || !userData.user) {
        alert("Please log in first.");
        return;
    }

    const { data, error } = await wizteriaSupabase
        .from("notifications")
.select("id, actor_id, post_id, message, notification_type, created_at, is_read")
        .eq("recipient_id", userData.user.id)
        .order("created_at", { ascending: false });

    if (error) {
        alert("Could not load notifications: " + error.message);
        return;
    }

    const count = data.filter(notification => !notification.is_read).length;

    const countElement = document.getElementById("notificationCount");

    if (countElement) {
        countElement.textContent = count > 0 ? `(${count})` : "";
    }

    const list = document.getElementById("notificationsList");
    list.replaceChildren();

    if (!data || data.length === 0) {
        list.textContent = "No notifications yet.";
        return;
    }

    data.forEach(notification => {
        const item = document.createElement("div");

        item.textContent =
            "🔔 " + notification.message + " — " +
            new Date(notification.created_at).toLocaleString();
item.style.cursor = "pointer";

item.onclick = () => {
    if (notification.notification_type === "follow") {
        openUserProfile(notification.actor_id);
    } else if (notification.post_id) {
        openPost(notification.post_id);
    }
};
        list.appendChild(item);
    });
}
function openPost(postId) {
    showTab("home");

    setTimeout(() => {
        const post = document.getElementById("post-" + postId);

        if (post) {
            post.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        } else {
            alert("This post is not currently loaded. Please refresh the Home Feed.");
        }
    }, 500);
}
async function addReply(postId, commentId, commentOwnerId, input, commentsContainer) {
    const { data: userData, error: userError } =
        await wizteriaSupabase.auth.getUser();

    if (userError || !userData.user) {
        alert("Please log in first.");
        return;
    }

    const content = input.value.trim();

    if (!content) {
        alert("Please write a reply first.");
        return;
    }

    const { error } = await wizteriaSupabase
        .from("comments")
        .insert({
            post_id: postId,
            user_id: userData.user.id,
            parent_comment_id: commentId,
            content: content
        });

    if (error) {
        alert(error.message);
        return;
    }

const { error: replyNotificationError } =
    await wizteriaSupabase
        .from("notifications")
        .insert({
            recipient_id: commentOwnerId,
            actor_id: userData.user.id,
            notification_type: "reply",
            post_id: postId,
            message: "replied to your comment 💬"
        });

if (replyNotificationError) {
    alert("Reply notification error: " + replyNotificationError.message);
}


input.value = "";
alert("Your reply has been published!");
await loadComments(postId, commentsContainer);
}
async function toggleCommentLike(commentId, button, countElement) {
    const { data: userData, error: userError } =
        await wizteriaSupabase.auth.getUser();

    if (userError || !userData.user) {
        alert("Please log in first.");
        return;
    }

    const userId = userData.user.id;

    const { data: existingLike, error: checkError } =
        await wizteriaSupabase
            .from("comment_likes")
            .select("comment_id")
            .eq("comment_id", commentId)
            .eq("user_id", userId)
            .maybeSingle();

    if (checkError) {
        alert(checkError.message);
        return;
    }

    if (existingLike) {
        const { error } = await wizteriaSupabase
            .from("comment_likes")
            .delete()
            .eq("comment_id", commentId)
            .eq("user_id", userId);

        if (error) {
            alert(error.message);
            return;
        }

        button.textContent = "Like";
    } else {
const { error } = await wizteriaSupabase
    .from("comment_likes")
    .upsert({
        comment_id: commentId,
        user_id: userId
    }, {
        onConflict: "comment_id,user_id"
    });

        if (error) {
            alert(error.message);
            return;
        }

        button.textContent = "Liked ❤️";
const { data: commentOwner, error: ownerError } =
    await wizteriaSupabase
        .from("comments")
.select("user_id, post_id")
        .eq("id", commentId)
        .single();

if (!ownerError && commentOwner && commentOwner.user_id !== userId) {
    const { error: notificationError } =
        await wizteriaSupabase
            .from("notifications")
            .insert({
                recipient_id: commentOwner.user_id,
                actor_id: userId,
                notification_type: "comment_like",
post_id: commentOwner.post_id,
                message: "liked your comment ❤️"
            });

    if (notificationError) {
        alert("Notification error: " + notificationError.message);
    }
}
        
    }

    const { count, error: countError } =
        await wizteriaSupabase
            .from("comment_likes")
            .select("*", { count: "exact", head: true })
            .eq("comment_id", commentId);

    if (countError) {
        alert(countError.message);
        return;
    }

    countElement.textContent = count || 0;
}
async function deleteComment(commentId, postId, commentsContainer) {
    const confirmDelete = confirm(
        "Are you sure you want to delete this comment?"
    );

    if (!confirmDelete) {
        return;
    }

    const { error } = await wizteriaSupabase
        .from("comments")
        .delete()
        .eq("id", commentId);

    if (error) {
        alert("Could not delete comment: " + error.message);
        return;
    }

    alert("Comment deleted successfully!");

    await loadComments(postId, commentsContainer);
}
async function editComment(commentId, oldContent, postId, commentsContainer) {
    const newContent = prompt("Edit your comment:", oldContent);

    if (newContent === null) {
        return;
    }

    if (!newContent.trim()) {
        alert("Comment cannot be empty.");
        return;
    }

    const { data: userData, error: userError } =
        await wizteriaSupabase.auth.getUser();

    if (userError || !userData.user) {
        alert("Please log in first.");
        return;
    }

    const { error } = await wizteriaSupabase
        .from("comments")
        .update({ content: newContent.trim() })
        .eq("id", commentId)
        .eq("user_id", userData.user.id);

    if (error) {
        alert("Could not edit comment: " + error.message);
        return;
    }

    alert("Comment updated successfully! 💜");

    await loadComments(postId, commentsContainer);
}
async function reportComment(commentId) {
    const reason = prompt(
        "Why are you reporting this comment?\n\n1. Harassment or bullying\n2. Spam\n3. Hate speech\n4. Inappropriate content\n5. Other"
    );

    if (reason === null) {
        return;
    }

    const reasons = {
        "1": "Harassment or bullying",
        "2": "Spam",
        "3": "Hate speech",
        "4": "Inappropriate content",
        "5": "Other"
    };

    const selectedReason = reasons[reason.trim()];

    if (!selectedReason) {
        alert("Please enter a number from 1 to 5.");
        return;
    }

    const { data: userData, error: userError } =
        await wizteriaSupabase.auth.getUser();

    if (userError || !userData.user) {
        alert("Please log in first.");
        return;
    }

    const { error } = await wizteriaSupabase
        .from("comment_reports")
        .insert({
            comment_id: commentId,
            reporter_id: userData.user.id,
            reason: selectedReason
        });

    if (error) {
        alert("Report failed: " + error.message);
        return;
    }

    alert("Thank you. Your report has been submitted.");
}
async function loadAdminReports() {
    const reportsContainer = document.getElementById("adminReports");

    const { data: userData } = await wizteriaSupabase.auth.getUser();

    if (!userData.user) {
        reportsContainer.textContent = "Please log in first.";
        return;
    }

    const { data: admin, error: adminError } = await wizteriaSupabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", userData.user.id)
        .maybeSingle();

    if (adminError || !admin) {
        reportsContainer.textContent = "You do not have administrator access.";
        return;
    }

    const { data: reports, error } = await wizteriaSupabase
        .from("comment_reports")
        .select("id, comment_id, reporter_id, reason, created_at")
        .order("created_at", { ascending: false });

    if (error) {
        reportsContainer.textContent = "Error loading reports: " + error.message;
        return;
    }

    reportsContainer.innerHTML = "";

    if (!reports || reports.length === 0) {
        reportsContainer.textContent = "No reports yet.";
        return;
    }

    for (const report of reports) {
        const { data: comment } = await wizteriaSupabase
            .from("comments")
            .select("content")
            .eq("id", report.comment_id)
            .maybeSingle();

        const reportBox = document.createElement("div");
        reportBox.style.border = "1px solid #999";
        reportBox.style.padding = "12px";
        reportBox.style.margin = "10px 0";

        const reason = document.createElement("p");
        reason.textContent = "Reason: " + report.reason;

        const content = document.createElement("p");
        content.textContent = "Comment: " + (comment?.content || "Comment unavailable");

        const date = document.createElement("p");
        date.textContent = "Reported: " + new Date(report.created_at).toLocaleString();

        reportBox.append(reason, content, date);
const deleteButton = document.createElement("button");
deleteButton.textContent = "Delete Reported Comment";
deleteButton.style.background = "red";
deleteButton.style.color = "white";

deleteButton.onclick = async function () {
    const confirmDelete = confirm(
        "Are you sure you want to delete this comment?"
    );

    if (!confirmDelete) return;

    const { error } = await wizteriaSupabase
        .from("comments")
        .delete()
        .eq("id", report.comment_id);

if (error) {
    alert("Delete error: " + JSON.stringify(error));
    return;
}

    alert("Reported comment deleted successfully! 💜");
    await loadAdminReports();
};

reportBox.appendChild(deleteButton);
const dismissButton = document.createElement("button");
dismissButton.textContent = "Dismiss Report";

dismissButton.onclick = async function () {
    const confirmDismiss = confirm(
        "Dismiss this report without deleting the comment?"
    );

    if (!confirmDismiss) return;

    const { error } = await wizteriaSupabase
        .from("comment_reports")
        .delete()
        .eq("id", report.id);

    if (error) {
        alert("Could not dismiss report: " + error.message);
        return;
    }

    alert("Report dismissed successfully! 💜");
    await loadAdminReports();
};

reportBox.appendChild(dismissButton);
        reportsContainer.appendChild(reportBox);
    }
}
async function suspendUser(userId, username) {
    const reason = prompt(
        "Why are you suspending @" + username + "?"
    );

    if (!reason || !reason.trim()) {
        alert("Please enter a reason.");
        return;
    }

    const confirmSuspend = confirm(
        "Record a suspension for @" + username + "?"
    );

    if (!confirmSuspend) return;

    const { data: userData, error: authError } =
        await wizteriaSupabase.auth.getUser();

    if (authError || !userData.user) {
        alert("Please log in first.");
        return;
    }
const { data: admin, error: adminError } =
    await wizteriaSupabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", userData.user.id)
        .maybeSingle();

if (adminError || !admin) {
    alert("Administrator access required.");
    return;
}
    const { data, error } = await wizteriaSupabase
        .from("user_suspensions")
        .upsert({
            user_id: userId,
            reason: reason.trim(),
            created_by: userData.user.id,
            suspended_until: null
        }, { onConflict: "user_id" })
        .select("user_id, reason")
        .single();

    if (error) {
        alert("Suspension error: " + error.message);
        return;
    }

    if (!data) {
        alert("No suspension record was returned. Please check Supabase.");
        return;
    }

    alert("Suspension successfully saved for @" + username + "! 💜");
const { error: logError } = await wizteriaSupabase
    .from("admin_activity_logs")
    .insert({
        admin_id: userData.user.id,
        target_user_id: userId,
        action: "SUSPEND_ACCOUNT",
        reason: reason.trim()
    });

if (logError) {
    alert("Suspension saved, but activity log failed: " + logError.message);
}

    await loadSuspendedUsers();
}
async function loadSuspendedUsers() {
    const list = document.getElementById("suspendedUsersList");

    const { data: userData } = await wizteriaSupabase.auth.getUser();

    if (!userData.user) {
        list.textContent = "Please log in first.";
        return;
    }

    const { data: admin, error: adminError } = await wizteriaSupabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", userData.user.id)
        .maybeSingle();

    if (adminError || !admin) {
        list.textContent = "Administrator access required.";
        return;
    }

    const { data: suspensions, error } = await wizteriaSupabase
        .from("user_suspensions")
        .select("user_id, reason, created_at")
        .order("created_at", { ascending: false });

    if (error) {
        list.textContent = "Error: " + error.message;
        return;
    }

    list.innerHTML = "";

    if (!suspensions || suspensions.length === 0) {
        list.textContent = "No suspended users.";
        return;
    }

    const userIds = suspensions.map(item => item.user_id);

    const { data: profiles } = await wizteriaSupabase
        .from("profiles")
        .select("id, username")
        .in("id", userIds);

    for (const suspension of suspensions) {
        const item = document.createElement("div");
        item.style.padding = "10px";
        item.style.border = "1px solid #999";
        item.style.margin = "8px 0";

        const profile = profiles?.find(
            p => p.id === suspension.user_id
        );

        const details = document.createElement("p");
        details.textContent =
            "Username: @" + (profile?.username || "Unknown") +
            " | Reason: " + suspension.reason;

        const restoreButton = document.createElement("button");
        restoreButton.textContent = "Restore User";

        restoreButton.onclick = async function () {
            if (!confirm("Remove the suspension record for this user?")) {
                return;
            }

            const { error } = await wizteriaSupabase
                .from("user_suspensions")
                .delete()
                .eq("user_id", suspension.user_id);

            if (error) {
                alert("Restore error: " + error.message);
                return;
            }

            alert("Suspension record removed successfully! 💜");
const { data: currentUser } = await wizteriaSupabase.auth.getUser();

const { error: logError } = await wizteriaSupabase
    .from("admin_activity_logs")
    .insert({
        admin_id: currentUser.user.id,
        target_user_id: suspension.user_id,
        action: "RESTORE_ACCOUNT",
        reason: "Suspension record removed"
    });

if (logError) {
    alert("Account restored, but activity log failed: " + logError.message);
}
            await loadSuspendedUsers();
        };

        item.appendChild(details);
        item.appendChild(restoreButton);
        list.appendChild(item);
    }
}
async function loadAdminActivityLogs() {
    const container = document.getElementById("adminActivityLogs");

    if (!container) return;

    const { data: userData } = await wizteriaSupabase.auth.getUser();

    if (!userData.user) {
        container.textContent = "Please log in first.";
        return;
    }

    const { data: admin, error: adminError } = await wizteriaSupabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", userData.user.id)
        .maybeSingle();

    if (adminError || !admin) {
        container.textContent = "Administrator access required.";
        return;
    }

    const { data: logs, error } = await wizteriaSupabase
        .from("admin_activity_logs")
        .select("id, admin_id, target_user_id, action, reason, created_at")
        .order("created_at", { ascending: false })
        .limit(50);

    if (error) {
        container.textContent = "Error loading activity: " + error.message;
        return;
    }

    container.replaceChildren();

    if (!logs || logs.length === 0) {
        container.textContent = "No admin activity recorded yet.";
        return;
    }

    const userIds = [...new Set(
        logs.flatMap(log => [log.admin_id, log.target_user_id].filter(Boolean))
    )];

    const { data: profiles, error: profileError } = await wizteriaSupabase
        .from("profiles")
        .select("id, username")
        .in("id", userIds);

    if (profileError) {
        container.textContent = "Error loading usernames: " + profileError.message;
        return;
    }
const profileList = profiles || [];
    for (const log of logs) {
const adminProfile = profileList.find(p => p.id === log.admin_id);
const targetProfile = profileList.find(p => p.id === log.target_user_id);

        const box = document.createElement("div");
        box.style.border = "1px solid #999";
        box.style.padding = "12px";
        box.style.margin = "10px 0";

        const adminText = document.createElement("p");
        adminText.textContent = "Administrator: @" +
            (adminProfile?.username || "Unknown");

        const targetText = document.createElement("p");
        targetText.textContent = "Affected user: @" +
            (targetProfile?.username || "Unknown");

        const actionText = document.createElement("p");
        actionText.textContent = "Action: " + log.action;

        const reasonText = document.createElement("p");
        reasonText.textContent = "Reason: " + (log.reason || "None");

        const dateText = document.createElement("p");
        dateText.textContent = "Date: " +
            new Date(log.created_at).toLocaleString();

        box.append(
            adminText,
            targetText,
            actionText,
            reasonText,
            dateText
        );

        container.appendChild(box);
    }
}
async function searchAdminUsers() {
    const input = document.getElementById("adminUserSearch");
    const results = document.getElementById("adminUserResults");

    const username = input.value.trim().replace(/^@/, "");

    if (!username) {
        results.textContent = "Enter a username to search.";
        return;
    }

    results.textContent = "Searching...";

    const { data: userData } = await wizteriaSupabase.auth.getUser();

    if (!userData.user) {
        results.textContent = "Please log in first.";
        return;
    }

    const { data: admin, error: adminError } = await wizteriaSupabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", userData.user.id)
        .maybeSingle();

    if (adminError || !admin) {
        results.textContent = "Administrator access required.";
        return;
    }

    const { data: profiles, error } = await wizteriaSupabase
        .from("profiles")
        .select("id, username, bio, created_at")
        .ilike("username", "%" + username + "%")
        .limit(20);

    if (error) {
        results.textContent = "Search error: " + error.message;
        return;
    }

    results.replaceChildren();

    if (!profiles || profiles.length === 0) {
        results.textContent = "No users found.";
        return;
    }

    for (const profile of profiles) {
        const box = document.createElement("div");
        box.style.border = "1px solid #999";
        box.style.padding = "12px";
        box.style.margin = "10px 0";

        const name = document.createElement("p");
        name.textContent = "Username: @" + profile.username;

        const bio = document.createElement("p");
        bio.textContent = "Bio: " + (profile.bio || "No biography");

        const created = document.createElement("p");
        created.textContent = "Profile created: " +
            (profile.created_at
                ? new Date(profile.created_at).toLocaleDateString()
                : "Unknown");

box.append(name, bio, created);
const viewButton = document.createElement("button");
viewButton.textContent = "View Profile";

viewButton.onclick = function () {
    viewAdminProfile(profile.id);
};


box.appendChild(viewButton);
const historyButton = document.createElement("button");
historyButton.textContent = "View Report History";

historyButton.onclick = function () {
    loadAdminReportHistory(profile.id, profile.username);
};

box.appendChild(historyButton);
const suspendButton = document.createElement("button");
suspendButton.textContent = "Suspend User";
suspendButton.style.background = "red";
suspendButton.style.color = "white";

suspendButton.onclick = function () {
    suspendUser(profile.id, profile.username);
};

box.appendChild(suspendButton);

        results.appendChild(box);
    }
}
async function loadAdminAccountReports() {
    const container = document.getElementById("adminAccountReports");

    if (!container) return;

    const { data: reports, error } = await wizteriaSupabase
        .from("account_reports")
.select("id, reporter_id, reported_user_id, reason, details, created_at, status")
.eq("status", "pending")
.order("created_at", { ascending: false });

    if (error) {
        container.textContent = "Error loading account reports: " + error.message;
        return;
    }

    container.replaceChildren();

    if (!reports || reports.length === 0) {
        container.textContent = "No account reports yet.";
        return;
    }

    const userIds = [...new Set(reports.map(report => report.reported_user_id))];

    const { data: profiles, error: profileError } = await wizteriaSupabase
        .from("profiles")
        .select("id, username")
        .in("id", userIds);

    if (profileError) {
        container.textContent = "Error loading usernames: " + profileError.message;
        return;
    }

    for (const report of reports) {
        const profile = profiles.find(p => p.id === report.reported_user_id);

        const box = document.createElement("div");
        box.style.border = "1px solid #999";
        box.style.padding = "12px";
        box.style.margin = "10px 0";

        const username = document.createElement("p");
        username.textContent = "Reported account: @" + (profile?.username || "Unknown");

        const reason = document.createElement("p");
        reason.textContent = "Reason: " + report.reason;

        const details = document.createElement("p");
        details.textContent = "Details: " + (report.details || "None");

        const date = document.createElement("p");
        date.textContent = "Reported: " + new Date(report.created_at).toLocaleString();

        box.append(username, reason, details, date);

        const suspendButton = document.createElement("button");
        suspendButton.textContent = "Suspend Account";
        suspendButton.style.background = "red";
        suspendButton.style.color = "white";

        suspendButton.onclick = () => {
            suspendUser(report.reported_user_id, profile?.username || "Wizteria User");
        };

        box.appendChild(suspendButton);
const historyButton = document.createElement("button");
historyButton.textContent = "View Report History";

historyButton.onclick = () => {
    loadAdminReportHistory(
        report.reported_user_id,
        profile?.username || "Wizteria User"
    );
};

box.appendChild(historyButton);
if (report.status === "pending") {
    const reviewButton = document.createElement("button");
    reviewButton.textContent = "Mark as Reviewed";

    reviewButton.onclick = async () => {
        const reason = prompt(
            "Enter your review notes:"
        );

        if (!reason || !reason.trim()) {
            alert("Please enter your review notes.");
            return;
        }

        if (!confirm("Mark this account report as reviewed?")) {
            return;
        }

        const { data: userData } =
            await wizteriaSupabase.auth.getUser();

        if (!userData.user) {
            alert("Please log in first.");
            return;
        }

        const { error } = await wizteriaSupabase
            .from("account_reports")
            .update({
                status: "reviewed",
                reviewed_by: userData.user.id,
                review_reason: reason.trim(),
                reviewed_at: new Date().toISOString()
            })
            .eq("id", report.id)
            .eq("status", "pending");

        if (error) {
            alert("Review error: " + error.message);
            return;
        }

        const { error: logError } = await wizteriaSupabase
            .from("admin_activity_logs")
            .insert({
                admin_id: userData.user.id,
                target_user_id: report.reported_user_id,
                action: "REVIEW_ACCOUNT_REPORT",
                reason: reason.trim()
            });

        if (logError) {
            alert("Report reviewed, but activity logging failed: " + logError.message);
        }

        alert("Account report marked as reviewed! 💜");

        await loadAdminAccountReports();
    };

    box.appendChild(reviewButton);
}
        const dismiss = document.createElement("button");
        dismiss.textContent = "Dismiss Report";


dismiss.onclick = async () => {
    const reason = prompt(
        "Why are you dismissing this account report?"
    );

    if (!reason || !reason.trim()) {
        alert("Please enter a reason.");
        return;
    }

    if (!confirm("Are you sure you want to dismiss this report?")) {
        return;
    }

    const { data: userData } =
        await wizteriaSupabase.auth.getUser();

    if (!userData.user) {
        alert("Please log in first.");
        return;
    }

const { error } = await wizteriaSupabase
    .from("account_reports")
    .update({
        status: "dismissed",
        reviewed_by: userData.user.id,
        review_reason: reason.trim(),
        reviewed_at: new Date().toISOString()
    })
    .eq("id", report.id);

    if (error) {
        alert("Dismiss error: " + error.message);
        return;
    }

    const { error: logError } = await wizteriaSupabase
        .from("admin_activity_logs")
        .insert({
            admin_id: userData.user.id,
            target_user_id: report.reported_user_id,
            action: "DISMISS_ACCOUNT_REPORT",
            reason: reason.trim()
        });


if (logError) {
    alert("Report dismissed, but activity logging failed: " + logError.message);
}
    alert("Account report dismissed successfully! 💜");

    await loadAdminAccountReports();
};

        box.appendChild(dismiss);
        container.appendChild(box);
    }
}

async function viewAdminProfile(userId) {
    const { data: profile, error } = await wizteriaSupabase
        .from("profiles")
        .select("id, username, full_name, bio, profile_photo_url")
        .eq("id", userId)
        .single();

    if (error) {
        alert("Could not load profile: " + error.message);
        return;
    }

    const viewer = document.getElementById("adminProfileView");

    document.getElementById("adminProfileName").textContent =
        profile.full_name || "Wizteria Member";

    document.getElementById("adminProfileUsername").textContent =
        "@" + (profile.username || "unknown");

    document.getElementById("adminProfileBio").textContent =
        profile.bio || "No biography";
const { count: postCount } = await wizteriaSupabase
    .from("posts")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId);

const { count: followerCount } = await wizteriaSupabase
    .from("follows")
    .select("*", { count: "exact", head: true })
    .eq("following_id", userId);

const { count: followingCount } = await wizteriaSupabase
    .from("follows")
    .select("*", { count: "exact", head: true })
    .eq("follower_id", userId);

document.getElementById("adminProfilePosts").textContent =
    (postCount || 0) + " Posts";

document.getElementById("adminProfileFollowers").textContent =
    (followerCount || 0) + " Followers";

document.getElementById("adminProfileFollowing").textContent =
    (followingCount || 0) + " Following";
    const photo = document.getElementById("adminProfileImage");
    const initial = document.getElementById("adminProfileInitial");

    if (profile.profile_photo_url) {
        photo.src = profile.profile_photo_url;
        photo.style.display = "block";
        initial.style.display = "none";
    } else {
        photo.style.display = "none";
        initial.style.display = "block";
        initial.textContent =
            (profile.username || "W").charAt(0).toUpperCase();
    }

    viewer.style.display = "block";
    viewer.scrollIntoView({ behavior: "smooth" });
}

async function loadAdminUserPosts() {
    const container = document.getElementById("adminUserPosts");

    container.textContent = "Loading user posts...";

    const username = document.getElementById("adminProfileUsername")
        .textContent.replace(/^@/, "");

    const { data: profile, error: profileError } =
        await wizteriaSupabase
            .from("profiles")
            .select("id")
            .eq("username", username)
            .single();

    if (profileError || !profile) {
        container.textContent = "Could not find this user.";
        return;
    }

    const { data: posts, error } = await wizteriaSupabase
        .from("posts")
        .select("id, user_id, content, created_at")
        .eq("user_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(20);

    if (error) {
        container.textContent = "Error loading posts: " + error.message;
        return;
    }

    container.replaceChildren();

    if (!posts || posts.length === 0) {
        container.textContent = "This user has no posts.";
        return;
    }

    for (const post of posts) {
        const box = document.createElement("div");
        box.style.border = "1px solid #999";
        box.style.padding = "12px";
        box.style.margin = "10px 0";

        const content = document.createElement("p");
        content.textContent = post.content || "No text content";

        const date = document.createElement("p");
        date.textContent = "Posted: " +
            new Date(post.created_at).toLocaleString();

        box.append(content, date);
const deleteButton = document.createElement("button");
deleteButton.textContent = "Delete Post";
deleteButton.style.background = "red";
deleteButton.style.color = "white";

deleteButton.onclick = async function () {
const deleteReason = prompt(
    "Why are you deleting this post? Please enter a reason:"
);

if (!deleteReason || !deleteReason.trim()) {
    alert("Deletion cancelled. A reason is required.");
    return;
}

if (!confirm("Are you sure you want to permanently delete this post?")) {
    return;
}

    const { error } = await wizteriaSupabase
        .from("posts")
        .delete()
        .eq("id", post.id);

    if (error) {
        alert("Delete failed: " + error.message);
        return;
    }

    alert("Post deleted successfully! 💜");
const { data: userData } = await wizteriaSupabase.auth.getUser();

if (userData.user) {
    const { error: logError } = await wizteriaSupabase
        .from("admin_activity_logs")
        .insert({
            admin_id: userData.user.id,
            target_user_id: post.user_id,
            action: "DELETE_POST",
reason: deleteReason.trim()
        });

    if (logError) {
        alert("Post deleted, but activity logging failed: " + logError.message);
    }
}
    await loadAdminUserPosts();
};

box.appendChild(deleteButton);
        container.appendChild(box);
    }
}
async function loadAdminReportHistory(userId, username) {
    const container = document.getElementById("adminReportHistory");

    container.textContent = "Loading report history...";

    const { data: reports, error } = await wizteriaSupabase
        .from("account_reports")
        .select("id, reason, details, status, review_reason, created_at, reviewed_at")
        .eq("reported_user_id", userId)
        .order("created_at", { ascending: false });

    if (error) {
        container.textContent = "Error loading history: " + error.message;
        return;
    }

    container.replaceChildren();

    const heading = document.createElement("h3");
    heading.textContent = "Report History for @" + username;
    container.appendChild(heading);

    if (!reports || reports.length === 0) {
        container.appendChild(
            document.createTextNode("No reports found for this account.")
        );
        return;
    }

    for (const report of reports) {
        const box = document.createElement("div");
        box.style.border = "1px solid #999";
        box.style.padding = "12px";
        box.style.margin = "10px 0";

        const reason = document.createElement("p");
const reasonLabels = {
    "1": "Fake account",
    "2": "Impersonation",
    "3": "Spam",
    "4": "Harassment",
    "5": "Other"
};

reason.textContent = "Report reason: " +
    (reasonLabels[report.reason] || report.reason);

        const details = document.createElement("p");
        details.textContent = "Details: " + (report.details || "None");

        const status = document.createElement("p");
        status.textContent = "Status: " + (report.status || "pending");

        const date = document.createElement("p");
        date.textContent = "Reported: " +
            new Date(report.created_at).toLocaleString();

        const review = document.createElement("p");
        review.textContent = "Admin review: " +
            (report.review_reason || "Not reviewed");
const reviewedDate = document.createElement("p");
reviewedDate.textContent = "Reviewed on: " +
    (report.reviewed_at
        ? new Date(report.reviewed_at).toLocaleString()
        : "Not reviewed yet");
box.append(reason, details, status, date, review, reviewedDate);

        container.appendChild(box);
    }

    container.scrollIntoView({ behavior: "smooth" });
}

async function loadStatusPrivacySettings() {

    const dropdown = document.getElementById("statusPrivacyMode");

    if (!dropdown) return;

    const { data: userData } =
        await wizteriaSupabase.auth.getUser();

    if (!userData.user) return;

    const { data, error } = await wizteriaSupabase
        .from("status_privacy")
        .select("privacy_mode")
        .eq("user_id", userData.user.id)
        .maybeSingle();

    if (error) {
        alert("Could not load Status privacy: " + error.message);
        return;
    }

    dropdown.value = data?.privacy_mode || "contacts";

    await loadStatusPrivacyContacts();
}

async function saveStatusPrivacy() {

    const dropdown = document.getElementById("statusPrivacyMode");

    if (!dropdown) return;

    const { data: userData } =
        await wizteriaSupabase.auth.getUser();

    if (!userData.user) {
        alert("Please log in first.");
        return;
    }

    const userId = userData.user.id;
    const mode = dropdown.value;

    const selectedUsers = Array.from(
        document.querySelectorAll(".status-privacy-contact:checked")
    ).map(checkbox => checkbox.value);

    const privacyData = {
        user_id: userId,
        privacy_mode: mode,
        excluded_users:
            mode === "exclude_selected" ? selectedUsers : [],
        selected_users:
            mode === "selected_only" ? selectedUsers : [],
        updated_at: new Date().toISOString()
    };

    const { error } = await wizteriaSupabase
        .from("status_privacy")
        .upsert(privacyData, {
            onConflict: "user_id"
        });

    if (error) {
        alert("Could not save Status privacy: " + error.message);
        return;
    }

    alert("Your Status privacy settings have been saved successfully!");
}
async function loadBlockedUsers() {

    const container = document.getElementById("blockedUsersList");

    if (!container) return;

    container.textContent = "Loading blocked users...";

    const { data: userData } = await wizteriaSupabase.auth.getUser();

    if (!userData.user) {
        container.textContent = "Please log in.";
        return;
    }

    const { data: blocks, error } = await wizteriaSupabase
        .from("user_blocks")
        .select("id, blocked_id")
        .eq("blocker_id", userData.user.id);

    if (error) {
        container.textContent = error.message;
        return;
    }

    container.replaceChildren();

    if (!blocks || blocks.length === 0) {
        container.textContent = "You have not blocked anyone.";
        return;
    }

    for (const block of blocks) {

        const { data: person } = await wizteriaSupabase
            .from("profiles")
            .select("username, full_name")
            .eq("id", block.blocked_id)
            .maybeSingle();

        const card = document.createElement("div");

        const name = document.createElement("p");
        name.textContent = "@" + (person?.username || "Unknown User");

        const button = document.createElement("button");
        button.textContent = "Unblock";

        button.onclick = async () => {

            const confirmed = confirm("Are you sure you want to unblock this user?");

            if (!confirmed) return;

            const { error: unblockError } = await wizteriaSupabase
                .from("user_blocks")
                .delete()
                .eq("id", block.id);

            if (unblockError) {
                alert(unblockError.message);
                return;
            }

            alert("User unblocked successfully.");
            await loadBlockedUsers();
        };

        card.appendChild(name);
        card.appendChild(button);

        container.appendChild(card);
    }
}

/* =====================================
   WIZTERIA MESSAGING SYSTEM
===================================== */

let wizteriaActiveConversationId = null;
let wizteriaCurrentUserId = null;
let wizteriaConversations = [];
let wizteriaMessagingOwnerId = null;
let wizteriaMessagesChannel = null;
let wizteriaReplyToMessageId = null;
// Get the logged-in user
async function wizteriaGetCurrentUser() {
    const { data, error } =
        await wizteriaSupabase.auth.getUser();

    if (error || !data.user) {
        throw new Error("Please log in to view your messages.");
    }

    wizteriaCurrentUserId = data.user.id;
    return data.user;
}

// Load conversations
async function loadConversations() {
    const list = document.getElementById("conversationList");

    if (!list) return;

    list.textContent = "Loading conversations...";

    try {
        await wizteriaGetCurrentUser();
// Detect when a different account logs in
if (wizteriaMessagingOwnerId !== wizteriaCurrentUserId) {
// Close the previous account's live connection
if (wizteriaMessagesChannel) {
    await wizteriaSupabase.removeChannel(
        wizteriaMessagesChannel
    );

    wizteriaMessagesChannel = null;
}
if (wizteriaInboxChannel) {
    await wizteriaSupabase.removeChannel(
        wizteriaInboxChannel
    );

    wizteriaInboxChannel = null;
}
    wizteriaMessagingOwnerId = wizteriaCurrentUserId;
// Start live updates for this account's inbox
await subscribeToWizteriaInbox();
    // Clear the previously selected conversation
    wizteriaActiveConversationId = null;

    // Clear old messages
    document.getElementById("messageList").innerHTML = "";

    // Hide the old chat
    document.getElementById("activeChat").classList.add("hidden");

    // Show the empty chat screen
    document.getElementById("chatEmptyState").classList.remove("hidden");
}
        const { data, error } =
            await wizteriaSupabase.rpc("get_my_conversations");

        if (error) throw error;

        wizteriaConversations = data || [];

        list.innerHTML = "";

        if (wizteriaConversations.length === 0) {
            list.textContent = "No conversations yet. Start by messaging an accepted contact.";
            return;
        }

        wizteriaConversations.forEach(conversation => {
            const item = document.createElement("div");
            item.className = "conversation-item";

            item.addEventListener("click", () => {
openWizteriaConversation(conversation, item);
            });

            const photo = document.createElement("img");
            photo.alt = "Profile";

            if (conversation.other_profile_photo) {
                photo.src = conversation.other_profile_photo;
            } else {
                photo.style.display = "none";
            }

            const info = document.createElement("div");
            info.className = "conversation-info";

            const username = document.createElement("h4");
            username.textContent =
                conversation.other_username || "Wizteria User";

            const preview = document.createElement("p");
            preview.textContent =
                conversation.last_message || "Start a conversation";

            info.append(username, preview);
            item.append(photo, info);

            if (Number(conversation.unread_count) > 0) {
                const unread = document.createElement("span");
                unread.className = "unread-badge";
                unread.textContent = conversation.unread_count;
                item.appendChild(unread);
            }

            list.appendChild(item);
        });

        filterConversations();

    } catch (error) {
        console.error("Inbox error:", error);
        list.textContent = error.message;
    }
}


// Open a conversation

async function openWizteriaConversation(conversation, selectedItem) {
    try {
        await wizteriaGetCurrentUser();

        wizteriaActiveConversationId =
            conversation.conversation_id;

        document.getElementById("chatEmptyState").classList.add("hidden");
        document.getElementById("activeChat").classList.remove("hidden");

        document.getElementById("chatUsername").textContent =
            conversation.other_username || "Wizteria User";

        const photo = document.getElementById("chatUserPhoto");

        if (conversation.other_profile_photo) {
            photo.src = conversation.other_profile_photo;
            photo.style.display = "block";
        } else {
            photo.style.display = "none";
        }

        document.querySelectorAll(".conversation-item").forEach(item => {
            item.classList.remove("active");
        });

        if (selectedItem) {
            selectedItem.classList.add("active");
        }

        const { error } = await wizteriaSupabase.rpc(
            "mark_conversation_messages_read",
            {
                p_conversation_id: wizteriaActiveConversationId
            }
        );

if (error) throw error;

// Connect live messaging
await subscribeToWizteriaMessages(
    wizteriaActiveConversationId
);

await loadWizteriaMessages();
await loadConversations();

    } catch (error) {
        console.error("Open conversation error:", error);
        alert(error.message);
    }
}



// Load messages in the selected conversation





async function loadWizteriaMessages() {
    const messageList = document.getElementById("messageList");

    if (!wizteriaActiveConversationId) return;

    messageList.textContent = "Loading messages...";

    try {
        const { data, error } = await wizteriaSupabase
            .from("messages")
            .select(`
                id,
                sender_id,
                receiver_id,
                content,
                created_at,
                is_read,
                reply_to_id,
                edited_at,
                deleted_for_everyone_at,
                message_type,
                media_path,
                duration_seconds
            `)
            .eq("conversation_id", wizteriaActiveConversationId)
            .order("created_at", { ascending: true });

        if (error) throw error;

        messageList.innerHTML = "";

        if (!data || data.length === 0) {
            messageList.textContent = "No messages yet. Say hello!";
            return;
        }

        // Load messages hidden by the current user
        const { data: hiddenMessages, error: hiddenError } =
            await wizteriaSupabase
                .from("message_deletions")
                .select("message_id")
                .eq("user_id", wizteriaCurrentUserId);

        if (hiddenError) throw hiddenError;

        const hiddenIds = new Set(
            (hiddenMessages || []).map(item => item.message_id)
        );

        // Hide messages deleted only by this user
        const visibleMessages = data.filter(
            message => !hiddenIds.has(message.id)
        );

        if (visibleMessages.length === 0) {
            messageList.textContent = "No messages yet. Say hello!";
            return;
        }

        // Load reactions
        const messageIds = visibleMessages.map(message => message.id);

        const { data: reactions, error: reactionError } =
            await wizteriaSupabase
                .from("message_reactions")
                .select("message_id, user_id, emoji")
                .in("message_id", messageIds);

        if (reactionError) throw reactionError;

        const reactionsByMessage = new Map();

        (reactions || []).forEach(reaction => {
            if (!reactionsByMessage.has(reaction.message_id)) {
                reactionsByMessage.set(reaction.message_id, []);
            }

            reactionsByMessage.get(reaction.message_id).push(reaction);
        });

        // Create secure temporary audio URLs
        const audioUrls = new Map();

        await Promise.all(
            visibleMessages
                .filter(message =>
                    message.message_type === "voice" &&
                    message.media_path &&
                    !message.deleted_for_everyone_at
                )
                .map(async message => {
                    try {
                        const { data: signedData, error: signedError } =
                            await wizteriaSupabase.storage
                                .from("voice-messages")
                                .createSignedUrl(message.media_path, 3600);

                        if (!signedError && signedData) {
                            audioUrls.set(
                                message.id,
                                signedData.signedUrl
                            );
                        }
                    } catch (audioError) {
                        console.error(
                            "Voice playback URL error:",
                            audioError
                        );
                    }
                })
        );

        const messageMap = new Map();

        visibleMessages.forEach(message => {
            messageMap.set(message.id, message);
        });

        visibleMessages.forEach(message => {
            const bubble = document.createElement("div");

            const isSent =
                message.sender_id === wizteriaCurrentUserId;

            const isDeleted =
                !!message.deleted_for_everyone_at;

            const isVoice =
                message.message_type === "voice";

            bubble.className = isSent
                ? "message-bubble message-sent"
                : "message-bubble message-received";

            // Original message preview for replies
            if (message.reply_to_id) {
                const originalMessage =
                    messageMap.get(message.reply_to_id);

                if (originalMessage) {
                    const replyQuote = document.createElement("div");
                    replyQuote.className = "message-reply-preview";

                    replyQuote.textContent =
                        originalMessage.deleted_for_everyone_at
                            ? "↪ This message was deleted"
                            : originalMessage.message_type === "voice"
                                ? "↪ 🎤 Voice message"
                                : "↪ " + originalMessage.content;

                    bubble.appendChild(replyQuote);
                }
            }

            // Message content
            const content = document.createElement("div");

            if (isDeleted) {
                content.textContent = "This message was deleted";
                content.style.fontStyle = "italic";
                content.style.color = "#777";
                bubble.appendChild(content);

            } else if (isVoice) {
                content.textContent = "🎤 Voice message";
                bubble.appendChild(content);

                const audioUrl = audioUrls.get(message.id);

                if (audioUrl) {
                    const audioPlayer = document.createElement("audio");

                    audioPlayer.controls = true;
                    audioPlayer.preload = "none";
                    audioPlayer.src = audioUrl;
                    audioPlayer.style.display = "block";
                    audioPlayer.style.width = "100%";
                    audioPlayer.style.maxWidth = "280px";
                    audioPlayer.style.marginTop = "8px";

                    bubble.appendChild(audioPlayer);

                    const durationLabel = document.createElement("small");

                    durationLabel.textContent =
                        "Duration: " +
                        (message.duration_seconds || 0) +
                        " seconds";

                    bubble.appendChild(durationLabel);

                } else {
                    const unavailable = document.createElement("small");
                    unavailable.textContent = "Audio is currently unavailable.";
                    bubble.appendChild(unavailable);
                }

            } else {
                content.textContent = message.content;
                bubble.appendChild(content);
            }

            // Edited label
            if (message.edited_at && !isDeleted) {
                const editedLabel = document.createElement("small");
                editedLabel.className = "message-edited";
                editedLabel.textContent = "Edited";
                bubble.appendChild(editedLabel);
            }

            // Message time
            const time = document.createElement("span");
            time.className = "message-time";
            time.textContent =
                new Date(message.created_at).toLocaleString();

            bubble.appendChild(time);

            // Reply button
            if (!isDeleted) {
                const replyButton = document.createElement("button");
                replyButton.type = "button";
                replyButton.className = "reply-action";
                replyButton.textContent = "Reply";

                replyButton.addEventListener("click", () => {
                    setWizteriaReply(
                        message.id,
                        isVoice ? "🎤 Voice message" : message.content
                    );
                });

                bubble.appendChild(replyButton);
            }

            // Edit button only for your own text messages
            if (isSent && !isDeleted && !isVoice) {
                const editButton = document.createElement("button");
                editButton.type = "button";
                editButton.className = "reply-action";
                editButton.textContent = "Edit";

                editButton.addEventListener("click", () => {
                    editWizteriaMessage(message.id, message.content);
                });

                bubble.appendChild(editButton);
            }

            // Delete for me button
            const deleteMeButton = document.createElement("button");
            deleteMeButton.type = "button";
            deleteMeButton.className = "reply-action";
            deleteMeButton.textContent = "Delete for me";

            deleteMeButton.addEventListener("click", async () => {
                const confirmed = confirm(
                    "Hide this message from your chat?"
                );

                if (!confirmed) return;

                try {
                    const { error } = await wizteriaSupabase.rpc(
                        "delete_message_for_me",
                        {
                            p_message_id: message.id
                        }
                    );

                    if (error) throw error;

                    await loadWizteriaMessages();

                } catch (error) {
                    alert("Could not delete message: " + error.message);
                }
            });

            bubble.appendChild(deleteMeButton);

            // Delete for everyone button
            if (isSent && !isDeleted) {
                const deleteEveryoneButton =
                    document.createElement("button");

                deleteEveryoneButton.type = "button";
                deleteEveryoneButton.className = "reply-action";
                deleteEveryoneButton.textContent = "Delete for everyone";

                deleteEveryoneButton.addEventListener("click", async () => {
                    const confirmed = confirm(
                        "Delete this message for everyone? This cannot be undone."
                    );

                    if (!confirmed) return;

                    try {
                        const { error } = await wizteriaSupabase.rpc(
                            "delete_message_for_everyone",
                            {
                                p_message_id: message.id
                            }
                        );

                        if (error) throw error;

                        await loadWizteriaMessages();

                    } catch (error) {
                        alert("Could not delete message: " + error.message);
                    }
                });

                bubble.appendChild(deleteEveryoneButton);
            }

            // Display existing message reactions
            const messageReactions =
                reactionsByMessage.get(message.id) || [];

            if (messageReactions.length > 0) {
                const reactionDisplay = document.createElement("div");

                reactionDisplay.style.display = "flex";
                reactionDisplay.style.flexWrap = "wrap";
                reactionDisplay.style.gap = "5px";
                reactionDisplay.style.marginTop = "8px";

                const reactionCounts = new Map();

                messageReactions.forEach(reaction => {
                    reactionCounts.set(
                        reaction.emoji,
                        (reactionCounts.get(reaction.emoji) || 0) + 1
                    );
                });

                reactionCounts.forEach((count, emoji) => {
                    const chip = document.createElement("span");

                    const mine = messageReactions.some(
                        reaction =>
                            reaction.emoji === emoji &&
                            reaction.user_id === wizteriaCurrentUserId
                    );

                    chip.textContent = emoji + " " + count;
                    chip.style.padding = "4px 8px";
                    chip.style.borderRadius = "15px";
                    chip.style.background = mine ? "#eadcff" : "#eee";
                    chip.style.border = mine
                        ? "1px solid #7540a8"
                        : "1px solid transparent";

                    reactionDisplay.appendChild(chip);
                });

                bubble.appendChild(reactionDisplay);
            }

            // Emoji reaction buttons
            if (!isDeleted) {
                const reactionPicker = document.createElement("div");

                reactionPicker.style.display = "flex";
                reactionPicker.style.flexWrap = "wrap";
                reactionPicker.style.gap = "4px";
                reactionPicker.style.marginTop = "8px";

                const availableEmojis = [
                    "❤️", "😂", "👍", "😮",
                    "😢", "😡", "🙏", "🎉"
                ];

                availableEmojis.forEach(emoji => {
                    const emojiButton = document.createElement("button");

                    emojiButton.type = "button";
                    emojiButton.textContent = emoji;
                    emojiButton.title = "React with " + emoji;

                    emojiButton.addEventListener("click", async () => {
                        emojiButton.disabled = true;

                        try {
                            await toggleWizteriaMessageReaction(
                                message.id,
                                emoji
                            );
                        } finally {
                            emojiButton.disabled = false;
                        }
                    });

                    reactionPicker.appendChild(emojiButton);
                });

                bubble.appendChild(reactionPicker);
            }

            // Read receipts
            if (isSent) {
                const receipt = document.createElement("span");
                receipt.className = "message-receipt";

                receipt.textContent = message.is_read ? "✓✓" : "✓";

                receipt.style.color = message.is_read
                    ? "#1687ff"
                    : "#777";

                receipt.title = message.is_read
                    ? "Read"
                    : "Sent";

                bubble.appendChild(receipt);
            }

            messageList.appendChild(bubble);
        });

        messageList.scrollTop = messageList.scrollHeight;

    } catch (error) {
        console.error("Message loading error:", error);

        messageList.textContent =
            "Could not load messages: " + error.message;
    }
}







async function toggleWizteriaMessageReaction(messageId, emoji) {
    const allowedEmojis = [
        "❤️", "😂", "👍", "😮",
        "😢", "😡", "🙏", "🎉"
    ];

    if (!allowedEmojis.includes(emoji)) {
        alert("This reaction is not supported.");
        return;
    }

    try {
        const { data: existingReaction, error: fetchError } =
            await wizteriaSupabase
                .from("message_reactions")
                .select("id, emoji")
                .eq("message_id", messageId)
                .eq("user_id", wizteriaCurrentUserId)
                .maybeSingle();

        if (fetchError) throw fetchError;

        // Remove the reaction if the same emoji is selected again
        if (existingReaction && existingReaction.emoji === emoji) {
            const { error } = await wizteriaSupabase
                .from("message_reactions")
                .delete()
                .eq("id", existingReaction.id);

            if (error) throw error;

        } else {
            // Add or change the reaction
            const { error } = await wizteriaSupabase
                .from("message_reactions")
                .upsert(
                    {
                        message_id: messageId,
                        user_id: wizteriaCurrentUserId,
                        emoji: emoji
                    },
                    {
                        onConflict: "message_id,user_id"
                    }
                );

            if (error) throw error;
        }

        await loadWizteriaMessages();

    } catch (error) {
        console.error("Message reaction error:", error);
        alert("Could not update reaction: " + error.message);
    }
}

// ======================================
// WIZTERIA VOICE MESSAGE RECORDING
// ======================================

let wizteriaVoiceRecorder = null;
let wizteriaVoiceChunks = [];
let wizteriaVoiceStartedAt = 0;
let wizteriaVoiceStopTimer = null;
let wizteriaVoiceMimeType = "";


async function startWizteriaVoiceRecording() {
    const recordButton = document.getElementById("voiceRecordButton");
    const stopButton = document.getElementById("voiceStopButton");
    const status = document.getElementById("voiceRecordingStatus");

    if (!wizteriaActiveConversationId) {
        alert("Please open a conversation first.");
        return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert("Microphone recording is unavailable on this page. Check that it is open using HTTPS.");
        return;
    }

    try {
        status.textContent = "Checking microphone permission...";

        const stream = await navigator.mediaDevices.getUserMedia({
            audio: true
        });

        status.textContent = "Microphone connected! Recording...";

        const supportedTypes = [
            "audio/webm",
            "audio/ogg",
            "audio/mp4"
        ];

        wizteriaVoiceMimeType = supportedTypes.find(
            type => MediaRecorder.isTypeSupported(type)
        ) || "";

        wizteriaVoiceRecorder = wizteriaVoiceMimeType
            ? new MediaRecorder(stream, { mimeType: wizteriaVoiceMimeType })
            : new MediaRecorder(stream);

        wizteriaVoiceChunks = [];

        wizteriaVoiceRecorder.ondataavailable = event => {
            if (event.data && event.data.size > 0) {
                wizteriaVoiceChunks.push(event.data);
            }
        };

        wizteriaVoiceRecorder.onstop = async () => {
            stream.getTracks().forEach(track => track.stop());

            const duration = Math.max(
                1,
                Math.ceil((Date.now() - wizteriaVoiceStartedAt) / 1000)
            );

            const mimeType = wizteriaVoiceRecorder.mimeType || "audio/webm";

            const audioBlob = new Blob(wizteriaVoiceChunks, {
                type: mimeType
            });

            wizteriaVoiceChunks = [];

            await uploadWizteriaVoiceMessage(
                audioBlob,
                duration,
                mimeType
            );
        };

        wizteriaVoiceRecorder.start();
        wizteriaVoiceStartedAt = Date.now();

        recordButton.disabled = true;
        stopButton.disabled = false;

        wizteriaVoiceStopTimer = setTimeout(() => {
            stopWizteriaVoiceRecording();
        }, 300000);

    } catch (error) {
        console.error("Voice recording diagnostic:", error);

        status.textContent = error.name + ": " + error.message;

        alert(
            "Microphone diagnostic:\n" +
            error.name + "\n" +
            error.message
        );
    }
}


function stopWizteriaVoiceRecording() {
    const recordButton = document.getElementById("voiceRecordButton");
    const stopButton = document.getElementById("voiceStopButton");
    const status = document.getElementById("voiceRecordingStatus");

    if (!wizteriaVoiceRecorder ||
        wizteriaVoiceRecorder.state !== "recording") {
        return;
    }

    clearTimeout(wizteriaVoiceStopTimer);

    recordButton.disabled = false;
    stopButton.disabled = true;
    status.textContent = "Preparing your voice message...";

    wizteriaVoiceRecorder.stop();
}

async function uploadWizteriaVoiceMessage(
    audioBlob,
    duration,
    mimeType
) {
    const status = document.getElementById("voiceRecordingStatus");
    const recordButton = document.getElementById("voiceRecordButton");

    try {
        status.textContent = "Uploading voice message...";

        const conversationId = wizteriaActiveConversationId;
        const userId = wizteriaCurrentUserId;

        let extension = "webm";

        if (mimeType.includes("ogg")) extension = "ogg";
        else if (mimeType.includes("mp4")) extension = "mp4";

        const fileName =
            Date.now() + "-" +
            Math.random().toString(36).slice(2) +
            "." + extension;

        const mediaPath =
            conversationId + "/" + userId + "/" + fileName;

        const { error: uploadError } =
            await wizteriaSupabase.storage
                .from("voice-messages")
                .upload(mediaPath, audioBlob, {
                    contentType: mimeType.split(";")[0],
                    upsert: false
                });

        if (uploadError) throw uploadError;

        const { error: sendError } =
            await wizteriaSupabase.rpc(
                "send_voice_conversation_message",
                {
                    p_conversation_id: conversationId,
                    p_media_path: mediaPath,
                    p_duration_seconds: duration
                }
            );

        if (sendError) {
            await wizteriaSupabase.storage
                .from("voice-messages")
                .remove([mediaPath]);

            throw sendError;
        }

        status.textContent = "Voice message sent successfully!";

        await loadWizteriaMessages();

    } catch (error) {
        console.error("Voice message upload error:", error);
        status.textContent = "Voice message could not be sent.";
        alert("Voice message error: " + error.message);

    } finally {
        recordButton.disabled = false;
    }
}




async function startWizteriaCall(callType) {
    const status = document.getElementById("wizteriaCallStatus");
    const voiceButton = document.getElementById("wizteriaVoiceCallButton");
    const videoButton = document.getElementById("wizteriaVideoCallButton");
    const panel = document.getElementById("wizteriaActiveCallPanel");
    const info = document.getElementById("wizteriaActiveCallInfo");
    const title = document.getElementById("wizteriaActiveCallTitle");

    if (!wizteriaActiveConversationId) {
        status.textContent = "Please open a conversation first.";
        return;
    }

    if (callType !== "voice" && callType !== "video") {
        status.textContent = "Invalid call type.";
        return;
    }

    if (callType === "video") {
        status.textContent =
            "Video calling is coming soon. Voice calls are being prepared first.";
        return;
    }

    if (wizteriaActiveCallId) {
        status.textContent = "A call is already active.";
        return;
    }

    if (wizteriaCallStarting) {
        return;
    }

    wizteriaCallStarting = true;

    if (voiceButton) voiceButton.disabled = true;
    if (videoButton) videoButton.disabled = true;

    status.textContent = "Requesting microphone access...";

    try {
        const audioReady = await prepareWizteriaCallAudio();

        if (!audioReady) {
            throw new Error("Microphone access is required.");
        }

        wizteriaCallAccepted = false;
        wizteriaPendingLocalIceCandidates = [];
        wizteriaPendingIceCandidates = [];
        wizteriaCallEnded = false;
        wizteriaCallOfferStartedFor = null;

        const { data, error } = await wizteriaSupabase.rpc(
            "start_wizteria_call",
            {
                p_conversation_id: wizteriaActiveConversationId,
                p_call_type: callType
            }
        );

        if (error) throw error;

        wizteriaActiveCallId = data;
        wizteriaCallType = callType;

        if (panel) panel.style.display = "block";
        if (title) title.textContent = "Wizteria Voice Call";
        if (info) {
            info.textContent = "Waiting for the other person to answer...";
        }

        createWizteriaPeerConnection();

        if (wizteriaCallChannel) {
            await wizteriaSupabase.removeChannel(
                wizteriaCallChannel
            );
            wizteriaCallChannel = null;
        }

        const currentCallId = wizteriaActiveCallId;

        const channel = wizteriaSupabase
            .channel("wizteria-call-" + currentCallId)
            .on(
                "postgres_changes",
                {
                    event: "INSERT",
                    schema: "public",
                    table: "call_signals",
                    filter: "call_id=eq." + currentCallId
                },
                payload => {
                    processWizteriaCallSignal(payload.new);
                }
            );

        await new Promise((resolve, reject) => {
            channel.subscribe(subscriptionStatus => {
                if (subscriptionStatus === "SUBSCRIBED") {
                    wizteriaCallChannel = channel;
                    resolve();
                }

                if (
                    subscriptionStatus === "CHANNEL_ERROR" ||
                    subscriptionStatus === "TIMED_OUT" ||
                    subscriptionStatus === "CLOSED"
                ) {
                    reject(
                        new Error("Call signaling subscription failed.")
                    );
                }
            });
        });

        await listenForWizteriaCallStatus(currentCallId);

        status.textContent =
            "Calling... Waiting for the other person to answer.";

} catch (error) {
    console.error("Wizteria call startup failed:", error);
    console.error("Call ID at failure:", wizteriaActiveCallId);
    console.error("Call starting state:", wizteriaCallStarting);

        status.textContent = "Call error: " + error.message;

        const failedCallId = wizteriaActiveCallId;

        if (failedCallId) {
            const { error: endError } = await wizteriaSupabase.rpc(
                "end_wizteria_call",
                { p_call_id: failedCallId }
            );

            if (endError) {
                console.error(
                    "Wizteria call cancellation error:",
                    endError
                );
            }
        }

        await cleanupWizteriaCall();

    } finally {
        wizteriaCallStarting = false;

        if (voiceButton) voiceButton.disabled = false;
        if (videoButton) videoButton.disabled = false;
    }
}

// ===================================
// WIZTERIA LIVE CALL SYSTEM
// ===================================

let wizteriaActiveCallId = null;
let wizteriaPeerConnection = null;
let wizteriaLocalStream = null;
let wizteriaCallChannel = null;
let wizteriaCallStatusChannel = null;
let wizteriaIncomingCallChannel = null;
let wizteriaCallType = null;
let wizteriaCallEnded = false;
let wizteriaCallOfferStartedFor = null;
const wizteriaCallConfiguration = {
    iceServers: [
        {
            urls: "stun:stun.l.google.com:19302"
        },
        {
            urls: "stun:stun1.l.google.com:19302"
        }
    ]
};


async function prepareWizteriaCallAudio() {
    try {
        // Reuse an existing active microphone stream.
        if (
            wizteriaLocalStream &&
            wizteriaLocalStream.getAudioTracks().some(
                track => track.readyState === "live"
            )
        ) {
            const localAudio =
                document.getElementById("wizteriaLocalAudio");

            if (localAudio) {
                localAudio.srcObject = wizteriaLocalStream;
            }

            return true;
        }

        if (
            !navigator.mediaDevices ||
            !navigator.mediaDevices.getUserMedia
        ) {
            throw new Error(
                "Microphone access is not supported in this browser or connection."
            );
        }

        wizteriaLocalStream =
            await navigator.mediaDevices.getUserMedia({
                audio: true,
                video: false
            });

        const localAudio =
            document.getElementById("wizteriaLocalAudio");

        if (localAudio) {
            localAudio.srcObject = wizteriaLocalStream;
        }

        return true;

    } catch (error) {
        console.error(
            "Wizteria microphone error:",
            error
        );

        const status =
            document.getElementById("wizteriaCallStatus");

        if (status) {
            status.textContent =
                "Microphone access failed: " + error.message;
        }

        return false;
    }
}



function createWizteriaPeerConnection() {
    const currentCallId = wizteriaActiveCallId;

    const peerConnection =
        new RTCPeerConnection(wizteriaCallConfiguration);

    wizteriaPeerConnection = peerConnection;

    // Send local microphone audio into the connection.
    if (wizteriaLocalStream) {
        wizteriaLocalStream.getTracks().forEach(track => {
            peerConnection.addTrack(
                track,
                wizteriaLocalStream
            );
        });
    }

    // Receive the other person's audio.
    peerConnection.ontrack = async event => {
        if (
            wizteriaCallEnded ||
            wizteriaActiveCallId !== currentCallId ||
            wizteriaPeerConnection !== peerConnection
        ) {
            return;
        }

        const remoteAudio =
            document.getElementById("wizteriaRemoteAudio");

        if (remoteAudio && event.streams[0]) {
            remoteAudio.srcObject = event.streams[0];

            try {
                await remoteAudio.play();
            } catch (error) {
                console.log(
                    "Remote audio playback requires user interaction."
                );
            }
        }
    };

    // Handle outgoing ICE candidates.
    peerConnection.onicecandidate = async event => {
        if (
            !event.candidate ||
            !currentCallId ||
            wizteriaCallEnded ||
            wizteriaActiveCallId !== currentCallId ||
            wizteriaPeerConnection !== peerConnection
        ) {
            return;
        }

        const candidate = event.candidate.toJSON();

        if (!wizteriaCallAccepted) {
            wizteriaPendingLocalIceCandidates.push(candidate);
            return;
        }

        try {
            const { error } = await wizteriaSupabase.rpc(
                "send_wizteria_call_signal",
                {
                    p_call_id: currentCallId,
                    p_signal_type: "ice-candidate",
                    p_signal_data: candidate
                }
            );

            if (error) throw error;

        } catch (error) {
            console.error(
                "Wizteria ICE candidate error:",
                error
            );

            if (
                !wizteriaCallEnded &&
                wizteriaActiveCallId === currentCallId &&
                wizteriaPeerConnection === peerConnection
            ) {
                wizteriaPendingLocalIceCandidates.push(candidate);
            }
        }
    };

    return peerConnection;
}

let wizteriaCallAccepted = false;
let wizteriaCallAccepting = false;
let wizteriaCallStarting = false;
let wizteriaPendingLocalIceCandidates = [];
let wizteriaPendingIceCandidates = [];

async function flushWizteriaLocalIceCandidates() {
    if (!wizteriaActiveCallId || !wizteriaCallAccepted) {
        return;
    }

    const currentCallId = wizteriaActiveCallId;
    const candidates = [...wizteriaPendingLocalIceCandidates];

    wizteriaPendingLocalIceCandidates = [];

    for (const candidate of candidates) {
        if (
            wizteriaCallEnded ||
            wizteriaActiveCallId !== currentCallId ||
            !wizteriaCallAccepted
        ) {
            wizteriaPendingLocalIceCandidates.unshift(
                ...candidates.slice(candidates.indexOf(candidate))
            );
            return;
        }

        try {
            const { error } = await wizteriaSupabase.rpc(
                "send_wizteria_call_signal",
                {
                    p_call_id: currentCallId,
                    p_signal_type: "ice-candidate",
                    p_signal_data: candidate
                }
            );

            if (error) throw error;

        } catch (error) {
            console.error(
                "Wizteria ICE candidate error:",
                error
            );

            const remainingCandidates =
                candidates.slice(candidates.indexOf(candidate));

            wizteriaPendingLocalIceCandidates.unshift(
                ...remainingCandidates
            );

            return;
        }
    }
}

async function processWizteriaCallSignal(signal) {
    if (
        !signal ||
        !wizteriaPeerConnection ||
        !wizteriaActiveCallId ||
        signal.call_id !== wizteriaActiveCallId ||
        wizteriaCallEnded
    ) {
        return;
    }

    const currentCallId = signal.call_id;
    const peerConnection = wizteriaPeerConnection;

    try {
        const { data: { user }, error } =
            await wizteriaSupabase.auth.getUser();

        if (error || !user) return;

        if (
            wizteriaCallEnded ||
            wizteriaActiveCallId !== currentCallId ||
            wizteriaPeerConnection !== peerConnection
        ) {
            return;
        }

        // Ignore signals sent by this device.
        if (signal.sender_id === user.id) return;

        // Process queued ICE candidates safely.
        async function addPendingIceCandidates() {
            const candidates = [...wizteriaPendingIceCandidates];

            wizteriaPendingIceCandidates = [];

            for (let i = 0; i < candidates.length; i++) {
                if (
                    wizteriaCallEnded ||
                    wizteriaActiveCallId !== currentCallId ||
                    wizteriaPeerConnection !== peerConnection
                ) {
                    return;
                }

                try {
                    await peerConnection.addIceCandidate(
                        new RTCIceCandidate(candidates[i])
                    );
                } catch (error) {
                    console.error(
                        "Wizteria pending ICE error:",
                        error
                    );

                    if (
                        !wizteriaCallEnded &&
                        wizteriaActiveCallId === currentCallId &&
                        wizteriaPeerConnection === peerConnection
                    ) {
                        wizteriaPendingIceCandidates.unshift(
                            ...candidates.slice(i)
                        );
                    }

                    throw error;
                }
            }
        }

        if (signal.signal_type === "offer") {

            // Ignore duplicate offers.
            if (peerConnection.remoteDescription) {
                return;
            }

            await peerConnection.setRemoteDescription(
                new RTCSessionDescription(signal.signal_data)
            );

            if (
                wizteriaCallEnded ||
                wizteriaActiveCallId !== currentCallId ||
                wizteriaPeerConnection !== peerConnection
            ) {
                return;
            }

            const answer = await peerConnection.createAnswer();

            if (
                wizteriaCallEnded ||
                wizteriaActiveCallId !== currentCallId ||
                wizteriaPeerConnection !== peerConnection
            ) {
                return;
            }

            await peerConnection.setLocalDescription(answer);

            if (
                wizteriaCallEnded ||
                wizteriaActiveCallId !== currentCallId ||
                wizteriaPeerConnection !== peerConnection
            ) {
                return;
            }

            const { error: answerError } =
                await wizteriaSupabase.rpc(
                    "send_wizteria_call_signal",
                    {
                        p_call_id: currentCallId,
                        p_signal_type: "answer",
                        p_signal_data:
                            peerConnection.localDescription.toJSON()
                    }
                );

            if (answerError) throw answerError;

            await addPendingIceCandidates();

        } else if (signal.signal_type === "answer") {

            if (
                peerConnection.signalingState === "have-local-offer"
            ) {
                await peerConnection.setRemoteDescription(
                    new RTCSessionDescription(signal.signal_data)
                );

                if (
                    wizteriaCallEnded ||
                    wizteriaActiveCallId !== currentCallId ||
                    wizteriaPeerConnection !== peerConnection
                ) {
                    return;
                }

                await addPendingIceCandidates();
            }

        } else if (signal.signal_type === "ice-candidate") {

            if (peerConnection.remoteDescription) {
                await peerConnection.addIceCandidate(
                    new RTCIceCandidate(signal.signal_data)
                );

                if (
                    wizteriaCallEnded ||
                    wizteriaActiveCallId !== currentCallId ||
                    wizteriaPeerConnection !== peerConnection
                ) {
                    return;
                }

            } else {
                wizteriaPendingIceCandidates.push(
                    signal.signal_data
                );
            }
        }

    } catch (signalError) {
        console.error(
            "Wizteria signal processing error:",
            signalError
        );
    }
}


// ===================================
// ACCEPT AN INCOMING WIZTERIA CALL
// ===================================




async function acceptWizteriaIncomingCall() {
    const status = document.getElementById("wizteriaCallStatus");
    const panel = document.getElementById("wizteriaActiveCallPanel");
    const info = document.getElementById("wizteriaActiveCallInfo");
    const controls = document.getElementById("wizteriaIncomingCallControls");

    if (!wizteriaActiveCallId) {
        if (status) status.textContent = "No incoming call selected.";
        return;
    }
const { data: { user }, error: authError } =
    await wizteriaSupabase.auth.getUser();

if (authError || !user) {
    if (status) {
        status.textContent = "Please log in again to accept calls.";
    }
    return;
}
    if (wizteriaCallType === "video") {
        if (status) {
            status.textContent =
                "Video calling is not ready yet. Please reject this call for now.";
        }
        return;
    }

    if (wizteriaCallAccepting) return;

    const callId = wizteriaActiveCallId;
    wizteriaCallAccepting = true;

    if (controls) controls.style.display = "none";
    if (status) status.textContent = "Preparing your microphone...";

    try {
        wizteriaCallEnded = false;

        const audioReady = await prepareWizteriaCallAudio();

        if (
            wizteriaCallEnded ||
            wizteriaActiveCallId !== callId
        ) {
            return;
        }

        if (!audioReady) {
            throw new Error("Microphone access is required.");
        }

        wizteriaCallAccepted = false;
        wizteriaPendingLocalIceCandidates = [];
        wizteriaPendingIceCandidates = [];
        wizteriaCallOfferStartedFor = null;

        createWizteriaPeerConnection();

        if (wizteriaCallChannel) {
            const oldChannel = wizteriaCallChannel;
            wizteriaCallChannel = null;
            await wizteriaSupabase.removeChannel(oldChannel);
        }

        if (
            wizteriaCallEnded ||
            wizteriaActiveCallId !== callId
        ) {
            return;
        }

        const channel = wizteriaSupabase
            .channel("wizteria-call-" + callId)
            .on(
                "postgres_changes",
                {
                    event: "INSERT",
                    schema: "public",
                    table: "call_signals",
                    filter: "call_id=eq." + callId
                },
                payload => {
                    processWizteriaCallSignal(payload.new);
                }
            );

        await new Promise((resolve, reject) => {
            channel.subscribe(subscriptionStatus => {
                if (subscriptionStatus === "SUBSCRIBED") {
                    wizteriaCallChannel = channel;
                    resolve();
                }

                if (
                    subscriptionStatus === "CHANNEL_ERROR" ||
                    subscriptionStatus === "TIMED_OUT" ||
                    subscriptionStatus === "CLOSED"
                ) {
                    reject(
                        new Error(
                            "Could not connect to call notifications."
                        )
                    );
                }
            });
        });

        if (
            wizteriaCallEnded ||
            wizteriaActiveCallId !== callId
        ) {
            return;
        }

        await listenForWizteriaIncomingCallStatus(callId);

        if (
            wizteriaCallEnded ||
            wizteriaActiveCallId !== callId
        ) {
            return;
        }

        const { error } = await wizteriaSupabase.rpc(
            "respond_to_wizteria_call",
            {
                p_call_id: callId,
                p_response: "accepted"
            }
        );

        if (error) throw error;

        if (
            wizteriaCallEnded ||
            wizteriaActiveCallId !== callId
        ) {
            return;
        }

        wizteriaCallAccepted = true;

        await flushWizteriaLocalIceCandidates();

        if (
            wizteriaCallEnded ||
            wizteriaActiveCallId !== callId
        ) {
            return;
        }

        if (panel) panel.style.display = "block";
        if (controls) controls.style.display = "none";

        if (info) {
            info.textContent = "Call accepted. Connecting...";
        }

        if (status) {
            status.textContent = "You accepted the voice call.";
        }

    } catch (error) {
        console.error("Wizteria accept call error:", error);

        if (status) {
            status.textContent = "Accept call error: " + error.message;
        }

        try {
            const { data: currentCall, error: checkError } =
                await wizteriaSupabase
                    .from("calls")
                    .select("status")
                    .eq("id", callId)
                    .maybeSingle();

            if (checkError) throw checkError;

            if (currentCall?.status === "ringing") {
                const { error: rejectError } =
                    await wizteriaSupabase.rpc(
                        "respond_to_wizteria_call",
                        {
                            p_call_id: callId,
                            p_response: "rejected"
                        }
                    );

                if (rejectError) throw rejectError;

            } else if (currentCall?.status === "accepted") {
                const { error: endError } =
                    await wizteriaSupabase.rpc(
                        "end_wizteria_call",
                        {
                            p_call_id: callId
                        }
                    );

                if (endError) throw endError;
            }

        } catch (statusError) {
            console.error(
                "Wizteria failed-call status handling error:",
                statusError
            );

        } finally {
            if (wizteriaActiveCallId === callId) {
                await cleanupWizteriaCall();
            }
        }

    } finally {
        wizteriaCallAccepting = false;
    }
}


// ===================================
// REJECT AN INCOMING WIZTERIA CALL
// ===================================






async function rejectWizteriaIncomingCall() {
    const status = document.getElementById("wizteriaCallStatus");

    if (!wizteriaActiveCallId) {
        if (status) {
            status.textContent = "No incoming call selected.";
        }
        return;
    }

    if (wizteriaCallAccepting) {
        if (status) {
            status.textContent = "Please wait while the call action finishes.";
        }
        return;
    }

    const callId = wizteriaActiveCallId;

    try {
        const { error } = await wizteriaSupabase.rpc(
            "respond_to_wizteria_call",
            {
                p_call_id: callId,
                p_response: "rejected"
            }
        );

        if (error) throw error;

        if (status) {
            status.textContent = "You rejected the incoming call.";
        }

    } catch (error) {
        console.error("Wizteria reject call error:", error);

        if (status) {
            status.textContent =
                "Reject call error: " + error.message;
        }

    } finally {
        if (wizteriaActiveCallId === callId) {
            await cleanupWizteriaCall();
        }
    }
}



// ===================================
// LISTEN FOR INCOMING WIZTERIA CALLS
// ===================================




async function listenForWizteriaIncomingCalls() {
    const { data: { user }, error } =
        await wizteriaSupabase.auth.getUser();

    if (error || !user) {
        console.error(
            "Wizteria incoming-call authentication error:",
            error
        );
        return;
    }

    if (wizteriaIncomingCallChannel) {
        const oldChannel = wizteriaIncomingCallChannel;
        wizteriaIncomingCallChannel = null;
        await wizteriaSupabase.removeChannel(oldChannel);
    }

    function showIncomingCall(incomingCall) {
        if (!incomingCall || incomingCall.status !== "ringing") return;
        if (wizteriaActiveCallId) return;

        wizteriaActiveCallId = incomingCall.id;
        wizteriaCallType = incomingCall.call_type;
        wizteriaCallEnded = false;
        wizteriaCallAccepted = false;

        const panel = document.getElementById("wizteriaActiveCallPanel");
        const title = document.getElementById("wizteriaActiveCallTitle");
        const info = document.getElementById("wizteriaActiveCallInfo");
        const controls = document.getElementById("wizteriaIncomingCallControls");
        const status = document.getElementById("wizteriaCallStatus");

        if (panel) panel.style.display = "block";

        if (title) {
            title.textContent =
                incomingCall.call_type === "video"
                    ? "Incoming Video Call"
                    : "Incoming Voice Call";
        }

        if (info) {
            info.textContent = "Someone is calling you on Wizteria.";
        }

        if (controls) controls.style.display = "block";
        if (status) status.textContent = "Incoming call!";
    }

    const channel = wizteriaSupabase
        .channel("wizteria-incoming-calls-" + user.id)
        .on(
            "postgres_changes",
            {
                event: "INSERT",
                schema: "public",
                table: "calls",
                filter: "receiver_id=eq." + user.id
            },
            payload => {
                showIncomingCall(payload.new);
            }
        )
        .on(
            "postgres_changes",
            {
                event: "UPDATE",
                schema: "public",
                table: "calls",
                filter: "receiver_id=eq." + user.id
            },
            async payload => {
                const updatedCall = payload.new;

                if (
                    !updatedCall ||
                    updatedCall.id !== wizteriaActiveCallId
                ) return;

                if (updatedCall.status === "accepted") return;

                const terminalStatuses = [
                    "rejected",
                    "ended",
                    "missed",
                    "cancelled"
                ];

                if (!terminalStatuses.includes(updatedCall.status)) return;
                if (wizteriaCallAccepted) return;

                const status = document.getElementById("wizteriaCallStatus");

                if (status) {
                    status.textContent =
                        updatedCall.status === "cancelled"
                            ? "The caller cancelled the call."
                            : "The incoming call has ended.";
                }

                await cleanupWizteriaCall();
            }
        );

    wizteriaIncomingCallChannel = channel;

    try {
        await new Promise((resolve, reject) => {
            channel.subscribe((subscriptionStatus, err) => {
                console.log(
                    "Wizteria incoming-call subscription:",
                    subscriptionStatus
                );

                if (err) {
                    console.error(
                        "Wizteria Realtime details:",
                        err
                    );
                }

                if (subscriptionStatus === "SUBSCRIBED") {
                    resolve();
                }

                if (
                    subscriptionStatus === "CHANNEL_ERROR" ||
                    subscriptionStatus === "TIMED_OUT" ||
                    subscriptionStatus === "CLOSED"
                ) {
                    reject(
                        new Error(
                            "Incoming-call listener could not connect: " +
                            subscriptionStatus
                        )
                    );
                }
            });
        });

    } catch (error) {
        console.error(
            "Wizteria incoming-call listener error:",
            error
        );

        if (wizteriaIncomingCallChannel === channel) {
            wizteriaIncomingCallChannel = null;
        }

        await wizteriaSupabase.removeChannel(channel);
        return;
    }

    const { data: waitingCalls, error: waitingError } =
        await wizteriaSupabase
            .from("calls")
            .select("*")
            .eq("receiver_id", user.id)
            .eq("status", "ringing")
            .order("created_at", { ascending: false })
            .limit(1);

    if (waitingError) {
        console.error(
            "Wizteria waiting-call check error:",
            waitingError
        );
        return;
    }

    if (
        waitingCalls &&
        waitingCalls.length > 0 &&
        !wizteriaActiveCallId
    ) {
        showIncomingCall(waitingCalls[0]);
    }
}



async function cleanupWizteriaCall() {
    wizteriaCallEnded = true;
    wizteriaCallAccepted = false;
    wizteriaCallAccepting = false;
    wizteriaCallStarting = false;

    // Remove call signaling subscription safely.
    if (wizteriaCallChannel) {
        const channel = wizteriaCallChannel;
        wizteriaCallChannel = null;

        try {
            await wizteriaSupabase.removeChannel(channel);
        } catch (error) {
            console.error(
                "Wizteria signaling cleanup error:",
                error
            );
        }
    }

    // Remove call status subscription safely.
    if (wizteriaCallStatusChannel) {
        const channel = wizteriaCallStatusChannel;
        wizteriaCallStatusChannel = null;

        try {
            await wizteriaSupabase.removeChannel(channel);
        } catch (error) {
            console.error(
                "Wizteria status cleanup error:",
                error
            );
        }
    }

    // Close WebRTC connection.
    if (wizteriaPeerConnection) {
        const peerConnection = wizteriaPeerConnection;
        wizteriaPeerConnection = null;

        peerConnection.ontrack = null;
        peerConnection.onicecandidate = null;

        peerConnection.close();
    }

    // Stop microphone tracks.
    if (wizteriaLocalStream) {
        wizteriaLocalStream.getTracks().forEach(track => {
            track.stop();
        });

        wizteriaLocalStream = null;
    }

    const remoteAudio = document.getElementById(
        "wizteriaRemoteAudio"
    );

    const localAudio = document.getElementById(
        "wizteriaLocalAudio"
    );

    const panel = document.getElementById(
        "wizteriaActiveCallPanel"
    );

    const controls = document.getElementById(
        "wizteriaIncomingCallControls"
    );

    if (remoteAudio) {
        remoteAudio.pause();
        remoteAudio.srcObject = null;
    }

    if (localAudio) {
        localAudio.pause();
        localAudio.srcObject = null;
    }

    if (panel) panel.style.display = "none";
    if (controls) controls.style.display = "none";

    // Reset call information.
    wizteriaActiveCallId = null;
    wizteriaCallType = null;
    wizteriaCallOfferStartedFor = null;

    // Clear pending ICE candidates.
    wizteriaPendingIceCandidates = [];
    wizteriaPendingLocalIceCandidates = [];
}


async function endWizteriaLiveCall() {
    const status = document.getElementById("wizteriaCallStatus");

    if (wizteriaCallEnded) return;

    const callIdToEnd = wizteriaActiveCallId;

    wizteriaCallEnded = true;

    try {
        if (callIdToEnd) {
            const { error } = await wizteriaSupabase.rpc(
                "end_wizteria_call",
                {
                    p_call_id: callIdToEnd
                }
            );

            if (error) throw error;
        }

        if (status) {
            status.textContent = "Call ended.";
        }

    } catch (error) {
        console.error("Wizteria end-call error:", error);

        if (status) {
            status.textContent =
                "Call ended locally. " + error.message;
        }

    } finally {
        await cleanupWizteriaCall();
    }
}



async function listenForWizteriaCallStatus(callId) {
    if (wizteriaCallStatusChannel) {
        const oldChannel = wizteriaCallStatusChannel;
        wizteriaCallStatusChannel = null;

        await wizteriaSupabase.removeChannel(oldChannel);
    }

    // Identify the currently logged-in account.
    const {
        data: { user },
        error: authError
    } = await wizteriaSupabase.auth.getUser();

    if (authError || !user) {
        throw new Error("Please log in again.");
    }

    const currentUserId = user.id;

    const channel = wizteriaSupabase
        .channel("wizteria-call-status-" + callId)
        .on(
            "postgres_changes",
            {
                event: "UPDATE",
                schema: "public",
                table: "calls",
                filter: "id=eq." + callId
            },
            async payload => {
                if (
                    wizteriaActiveCallId !== callId ||
                    wizteriaCallEnded
                ) {
                    return;
                }

                const updatedCall = payload.new;

                if (!updatedCall) return;

                const info = document.getElementById(
                    "wizteriaActiveCallInfo"
                );

                const status = document.getElementById(
                    "wizteriaCallStatus"
                );

                if (updatedCall.status === "accepted") {
                    if (info) {
                        info.textContent =
                            "Recipient accepted. Starting connection...";
                    }

                    if (status) {
                        status.textContent = "Call accepted!";
                    }

                    // Only the caller is allowed to create an offer.
                    if (updatedCall.caller_id !== currentUserId) {
                        if (info) {
                            info.textContent =
                                "Call accepted. Waiting for caller connection...";
                        }

                        return;
                    }

                    try {
                        wizteriaCallAccepted = true;

                        await flushWizteriaLocalIceCandidates();

                        if (
                            wizteriaCallEnded ||
                            wizteriaActiveCallId !== callId
                        ) {
                            return;
                        }

                        await createWizteriaCallOffer();

                    } catch (error) {
                        console.error(
                            "Wizteria call offer error:",
                            error
                        );

                        if (
                            !wizteriaCallEnded &&
                            wizteriaActiveCallId === callId &&
                            info
                        ) {
                            info.textContent =
                                "Could not start the call connection: " +
                                error.message;
                        }
                    }

                    return;
                }

                const terminalStatuses = [
                    "rejected",
                    "ended",
                    "missed",
                    "cancelled"
                ];

                if (!terminalStatuses.includes(updatedCall.status)) {
                    return;
                }

                if (status) {
                    status.textContent =
                        "Call " + updatedCall.status + ".";
                }

                await cleanupWizteriaCall();
            }
        );

    try {
        await new Promise((resolve, reject) => {
            channel.subscribe(channelStatus => {
                if (channelStatus === "SUBSCRIBED") {
                    wizteriaCallStatusChannel = channel;
                    resolve();
                }

                if (
                    channelStatus === "CHANNEL_ERROR" ||
                    channelStatus === "TIMED_OUT" ||
                    channelStatus === "CLOSED"
                ) {
                    reject(
                        new Error(
                            "Could not connect to call status updates."
                        )
                    );
                }
            });
        });

    } catch (error) {
        if (wizteriaCallStatusChannel === channel) {
            wizteriaCallStatusChannel = null;
        }

        await wizteriaSupabase.removeChannel(channel);

        throw error;
    }
}



async function listenForWizteriaIncomingCallStatus(callId) {
    if (wizteriaCallStatusChannel) {
        await wizteriaSupabase.removeChannel(
            wizteriaCallStatusChannel
        );
        wizteriaCallStatusChannel = null;
    }

    const channel = wizteriaSupabase
        .channel("wizteria-incoming-call-status-" + callId)
        .on(
            "postgres_changes",
            {
                event: "UPDATE",
                schema: "public",
                table: "calls",
                filter: "id=eq." + callId
            },
            async payload => {
                if (
                    wizteriaActiveCallId !== callId ||
                    wizteriaCallEnded
                ) {
                    return;
                }

                const updatedCall = payload.new;

                if (
                    updatedCall.status === "ended" ||
                    updatedCall.status === "missed" ||
                    updatedCall.status === "cancelled" ||
                    updatedCall.status === "rejected"
                ) {
                    const status = document.getElementById(
                        "wizteriaCallStatus"
                    );

                    if (status) {
                        status.textContent =
                            "Call " + updatedCall.status + ".";
                    }

                    await cleanupWizteriaCall();
                }
            }
        );

    await new Promise((resolve, reject) => {
        channel.subscribe(channelStatus => {
            if (channelStatus === "SUBSCRIBED") {
                wizteriaCallStatusChannel = channel;
                resolve();
            }

            if (
                channelStatus === "CHANNEL_ERROR" ||
                channelStatus === "TIMED_OUT" ||
                channelStatus === "CLOSED"
            ) {
                reject(
                    new Error(
                        "Could not connect to incoming call status updates."
                    )
                );
            }
        });
    });
}


async function createWizteriaCallOffer() {
    if (!wizteriaActiveCallId || !wizteriaPeerConnection) {
        return;
    }

    if (wizteriaCallOfferStartedFor === wizteriaActiveCallId) {
        return;
    }

    const currentCallId = wizteriaActiveCallId;
    const peerConnection = wizteriaPeerConnection;

    wizteriaCallOfferStartedFor = currentCallId;

    try {
        const offer = await peerConnection.createOffer();

        if (
            wizteriaCallEnded ||
            wizteriaActiveCallId !== currentCallId ||
            wizteriaPeerConnection !== peerConnection
        ) {
            return;
        }

        await peerConnection.setLocalDescription(offer);

        if (
            wizteriaCallEnded ||
            wizteriaActiveCallId !== currentCallId ||
            wizteriaPeerConnection !== peerConnection
        ) {
            return;
        }

        const localDescription =
            peerConnection.localDescription.toJSON();

        const { error } = await wizteriaSupabase.rpc(
            "send_wizteria_call_signal",
            {
                p_call_id: currentCallId,
                p_signal_type: "offer",
                p_signal_data: localDescription
            }
        );

        if (error) throw error;

        if (
            wizteriaCallEnded ||
            wizteriaActiveCallId !== currentCallId ||
            wizteriaPeerConnection !== peerConnection
        ) {
            return;
        }

        const info = document.getElementById(
            "wizteriaActiveCallInfo"
        );

        if (info) {
            info.textContent = "Connecting... Please wait.";
        }

    } catch (error) {
        console.error("Wizteria offer error:", error);

        if (
            peerConnection.signalingState === "have-local-offer" &&
            wizteriaPeerConnection === peerConnection
        ) {
            try {
                await peerConnection.setLocalDescription({
                    type: "rollback"
                });
            } catch (rollbackError) {
                console.error(
                    "Wizteria offer rollback error:",
                    rollbackError
                );
            }
        }

        if (wizteriaCallOfferStartedFor === currentCallId) {
            wizteriaCallOfferStartedFor = null;
        }

        if (
            wizteriaActiveCallId === currentCallId &&
            wizteriaPeerConnection === peerConnection
        ) {
            const info = document.getElementById(
                "wizteriaActiveCallInfo"
            );

            if (info) {
                info.textContent =
                    "Could not establish the call: " + error.message;
            }
        }
    }
}

// Search conversations
function filterConversations() {
    const search = document
        .getElementById("chatSearch")
        .value.toLowerCase();

    document.querySelectorAll(".conversation-item").forEach(item => {
        const username =
            item.querySelector("h4").textContent.toLowerCase();

        item.style.display =
            username.includes(search) ? "flex" : "none";
    });
}


// Connect inbox loading to existing navigation
if (typeof window.showTab === "function") {
    const wizteriaOriginalShowTab = window.showTab;

    window.showTab = function(tabName) {
        wizteriaOriginalShowTab.apply(this, arguments);

if (tabName === "chats") {
    loadConversations();
} else {
    if (wizteriaMessagesChannel) {
        wizteriaSupabase.removeChannel(
            wizteriaMessagesChannel
        );

        wizteriaMessagesChannel = null;
    }
}
    };
}

console.log("Wizteria messaging interface loaded.");

// Send a message

async function sendChatMessage() {
    const input = document.getElementById("messageInput");
    const content = input.value.trim();

    if (!wizteriaActiveConversationId) {
        alert("Please open a conversation first.");
        return;
    }

    if (!content) {
        alert("Please type a message first.");
        return;
    }

    if (content.length > 5000) {
        alert("Your message cannot exceed 5,000 characters.");
        return;
    }

    const sendButton = document.querySelector(".chat-composer button");
    sendButton.disabled = true;

    try {
        await wizteriaGetCurrentUser();

        const { error } = await wizteriaSupabase.rpc(
            "send_conversation_message",
            {
                p_conversation_id: wizteriaActiveConversationId,
                p_content: content,
                p_reply_to_id: wizteriaReplyToMessageId
            }
        );

        if (error) throw error;

        input.value = "";
        wizteriaReplyToMessageId = null;

        const replyPreview = document.getElementById("replyPreview");
        if (replyPreview) {
            replyPreview.remove();
        }

        await loadWizteriaMessages();
        await loadConversations();

    } catch (error) {
        console.error("Send message error:", error);
        alert("Message could not be sent: " + error.message);
    } finally {
        sendButton.disabled = false;
    }
}


async function startWizteriaChatByUsername() {
    const input = document.getElementById("startChatUsername");
    const username = input.value.trim().replace(/^@/, "");

    if (!username) {
        alert("Enter a username.");
        return;
    }

    try {
        await wizteriaGetCurrentUser();

        const { data: profile, error: profileError } =
            await wizteriaSupabase
                .from("profiles")
                .select("id, username")
                .ilike("username", username)
                .maybeSingle();

        if (profileError) throw profileError;

        if (!profile) {
            alert("User not found.");
            return;
        }

        const { data: conversationId, error } =
            await wizteriaSupabase.rpc(
                "start_direct_conversation",
                { p_other_user: profile.id }
            );

        if (error) throw error;

        input.value = "";

        await loadConversations();

        const conversation = wizteriaConversations.find(
            item => item.conversation_id === conversationId
        );

        if (conversation) {
            await openWizteriaConversation(conversation);
        }

    } catch (error) {
        console.error("Start chat error:", error);
        alert(error.message);
    }
}
/* =====================================
   WIZTERIA LIVE MESSAGING
===================================== */


async function subscribeToWizteriaMessages(conversationId) {

    // Remove the previous live connection
    if (wizteriaMessagesChannel) {
        await wizteriaSupabase.removeChannel(
            wizteriaMessagesChannel
        );

        wizteriaMessagesChannel = null;
    }

    // Create the conversation listener
    wizteriaMessagesChannel = wizteriaSupabase
        .channel("wizteria-chat-" + conversationId)

        // Listen for new messages
        .on(
            "postgres_changes",
            {
                event: "INSERT",
                schema: "public",
                table: "messages",
                filter: "conversation_id=eq." + conversationId
            },
            async (payload) => {
                console.log(
                    "New Wizteria message received:",
                    payload.new
                );

                await loadWizteriaMessages();
                await loadConversations();
            }
        )

        // Listen for read-receipt updates
        .on(
            "postgres_changes",
            {
                event: "UPDATE",
                schema: "public",
                table: "messages",
                filter: "conversation_id=eq." + conversationId
            },
            async (payload) => {
                console.log(
                    "Wizteria read receipt updated:",
                    payload.new.is_read
                );

                await loadWizteriaMessages();
            }
        )

        .subscribe((status) => {
            console.log(
                "Wizteria live messaging status:",
                status
            );
        });
}

/* =====================================
   WIZTERIA INBOX LIVE UPDATES
===================================== */

let wizteriaInboxChannel = null;

async function subscribeToWizteriaInbox() {

    if (wizteriaInboxChannel) {
        await wizteriaSupabase.removeChannel(
            wizteriaInboxChannel
        );

        wizteriaInboxChannel = null;
    }

    wizteriaInboxChannel = wizteriaSupabase
        .channel("wizteria-inbox-" + wizteriaCurrentUserId)

        .on(
            "postgres_changes",
            {
                event: "INSERT",
                schema: "public",
                table: "messages",
                filter: "receiver_id=eq." + wizteriaCurrentUserId
            },
            async () => {
                await loadConversations();
            }
        )

        .subscribe((status) => {
            console.log(
                "Wizteria inbox live status:",
                status
            );
        });
}

function setWizteriaReply(messageId, messageContent) {
    wizteriaReplyToMessageId = messageId;

    let preview = document.getElementById("replyPreview");

    if (!preview) {
        preview = document.createElement("div");
        preview.id = "replyPreview";
        preview.className = "reply-preview";

        const composer = document.querySelector(".chat-composer");

        if (!composer) return;

        composer.parentNode.insertBefore(preview, composer);
    }

    preview.innerHTML = "";

    const replyText = document.createElement("span");
    replyText.textContent = "Replying to: " + messageContent;

    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.textContent = "Cancel";

    cancelButton.addEventListener("click", () => {
        wizteriaReplyToMessageId = null;
        preview.remove();
    });

    preview.append(replyText, cancelButton);
}

async function editWizteriaMessage(messageId, oldContent) {
    const newContent = prompt(
        "Edit your message:",
        oldContent
    );

    if (newContent === null) return;

    const trimmedContent = newContent.trim();

    if (!trimmedContent) {
        alert("Message cannot be empty.");
        return;
    }

    if (trimmedContent.length > 5000) {
        alert("Message cannot exceed 5,000 characters.");
        return;
    }

    if (trimmedContent === oldContent) {
        return;
    }

    try {
        const { error } = await wizteriaSupabase.rpc(
            "edit_conversation_message",
            {
                p_message_id: messageId,
                p_new_content: trimmedContent
            }
        );

        if (error) throw error;

        alert("Message edited successfully!");

        await loadWizteriaMessages();
        await loadConversations();

    } catch (error) {
        console.error("Message editing error:", error);
        alert("Could not edit message: " + error.message);
    }
}
// ===================================
// WIZTERIA AUTOMATIC SESSION RESTORE
// ===================================

async function restoreWizteriaSession() {
    try {
        const { data, error } =
            await wizteriaSupabase.auth.getSession();

        if (error) throw error;

        if (!data.session) {
            return;
        }

        const user = data.session.user;

        // Verify account suspension status.
        const { data: suspension, error: suspensionError } =
            await wizteriaSupabase
                .from("user_suspensions")
                .select("reason, suspended_until")
                .eq("user_id", user.id)
                .maybeSingle();

        if (suspensionError) throw suspensionError;

        if (
            suspension &&
            (
                !suspension.suspended_until ||
                new Date(suspension.suspended_until) > new Date()
            )
        ) {
            await wizteriaSupabase.auth.signOut();

            alert(
                "Your Wizteria account is suspended. Reason: " +
                suspension.reason
            );

            return;
        }

        const name =
            user.user_metadata.full_name || "Wizteria User";

        const username =
            user.user_metadata.username || user.email;

        const photoUrl =
            user.user_metadata.profile_photo_url;

        const profileImage =
            document.getElementById("profileImage");

        const profileInitial =
            document.getElementById("profileInitial");

        if (photoUrl) {
            if (profileImage) {
                profileImage.src = photoUrl;
                profileImage.style.display = "block";
            }

            if (profileInitial) {
                profileInitial.style.display = "none";
            }
        } else {
            if (profileImage) {
                profileImage.style.display = "none";
            }

            if (profileInitial) {
                profileInitial.style.display = "block";
            }
        }

        const profileName =
            document.getElementById("profileName");

        const profileUsername =
            document.getElementById("profileUsername");

        const profileBio =
            document.getElementById("profileBio");

        if (profileName) {
            profileName.textContent =
                name + " (@" + username + ")";
        }

        if (profileUsername) {
            profileUsername.textContent =
                "@" + (user.user_metadata.username || "wizteria_user");
        }

        if (profileBio) {
            profileBio.textContent =
                user.user_metadata.bio ||
                "Welcome to my Wizteria profile!";
        }

        showPage("dashboard");
        showTab("home");

        loadHomeFeed();
        loadFollowCounts();

        // Restore incoming-call notifications.
        listenForWizteriaIncomingCalls();

    } catch (error) {
        console.error(
            "Wizteria session restoration error:",
            error
        );
    }
}

// Check for an existing login when Wizteria loads.
restoreWizteriaSession();
