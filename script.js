const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const searchMessage = document.getElementById("search-message");


// Only set up search on pages that contain the search form.
if (searchForm) {
  searchForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const searchText = searchInput.value.trim().toLowerCase();
    let matchingPosts = 0;

   document.querySelectorAll("#post-list .post-card").forEach(function (card) {
      const title = card.querySelector("h3").textContent.toLowerCase();
      const category = card
        .querySelector(".category")
        .textContent.toLowerCase();

      const matches =
        title.includes(searchText) || category.includes(searchText);

      card.hidden = !matches;

      if (matches) {
        matchingPosts++;
      }
    });

    if (searchText === "") {
      searchMessage.textContent = "Showing all posts.";
    } else if (matchingPosts === 0) {
      searchMessage.textContent = "No posts found. Try another keyword.";
    } else {
      searchMessage.textContent =
        `${matchingPosts} post(s) found.`;
    }
  });
}

const registerForm = document.getElementById("register-form");

if (registerForm) {
  const fullNameInput = document.getElementById("full-name");
  const passwordInput = document.getElementById("register-password");
  const confirmPasswordInput = document.getElementById("confirm-password");
  const registerMessage = document.getElementById("register-message");

  registerForm.addEventListener("submit", function (event) {
    event.preventDefault();

    registerMessage.textContent = "";
    registerMessage.className = "";

    const fullName = fullNameInput.value.trim();

    if (fullName === "") {
      registerMessage.textContent = "Please enter a name.";
      registerMessage.className = "form-error";
      fullNameInput.focus();
      return;
    }

    if (passwordInput.value !== confirmPasswordInput.value) {
      registerMessage.textContent = "The passwords do not match.";
      registerMessage.className = "form-error";
      confirmPasswordInput.focus();
      return;
    }

    registerMessage.textContent =
      "The details passed the demo checks. No account was created.";

    registerMessage.className = "form-success";

    // Clear password fields after the demonstration.
    passwordInput.value = "";
    confirmPasswordInput.value = "";
  });
}

const loginForm = document.getElementById("login-form");

if (loginForm) {
  loginForm.addEventListener("submit", function (event) {
    event.preventDefault();

    // Clear the demo inputs before opening the next page.
    loginForm.reset();

    window.location.href = "dashboard.html";
  });
}

const POSTS_KEY = "blogspace-posts";

// Read saved posts and check that their structure is usable.
function loadPosts() {
  const savedPosts = localStorage.getItem(POSTS_KEY);

  if (savedPosts === null) {
    return [];
  }

  const posts = JSON.parse(savedPosts);

  const validPosts =
    Array.isArray(posts) &&
    posts.every(function (post) {
      return (
        post !== null &&
        typeof post === "object" &&
        typeof post.id === "string" &&
        typeof post.title === "string" &&
        typeof post.category === "string" &&
        typeof post.content === "string" &&
        typeof post.createdAt === "string" &&
        !Number.isNaN(Date.parse(post.createdAt))
      );
    });

  if (!validPosts) {
    throw new Error("Saved posts have an unexpected format.");
  }

  return posts;
}

// Handle the Create Blog form.
const createPostForm = document.getElementById("create-post-form");

if (createPostForm) {
  const editorMessage = document.getElementById("editor-message");

  createPostForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const title = document.getElementById("post-title").value.trim();
    const category = document.getElementById("post-category").value;
    const content = document.getElementById("post-content").value.trim();

    editorMessage.className = "form-error";

    if (!title || !category || !content) {
      editorMessage.textContent = "Please complete every field.";
      return;
    }

    try {
      const posts = loadPosts();

      const newPost = {
        id: crypto.randomUUID(),
        title: title,
        category: category,
        content: content,
        createdAt: new Date().toISOString()
      };

      // Add the newest post at the beginning.
      posts.unshift(newPost);

      localStorage.setItem(POSTS_KEY, JSON.stringify(posts));

      window.location.href = "dashboard.html";
    } catch (error) {
      editorMessage.textContent =
        "The post could not be saved. Your text is still here.";

      console.error(error);
    }
  });
}

// Display saved posts on the Dashboard.
const dashboardPosts = document.getElementById("dashboard-posts");

if (dashboardPosts) {
  const postCount = document.getElementById("post-count");
  const emptyState = document.getElementById("dashboard-empty");
  const dashboardMessage = document.getElementById("dashboard-message");

  try {
    const posts = loadPosts();

    postCount.textContent = posts.length;
    emptyState.hidden = posts.length > 0;

    posts.forEach(function (post) {
      const card = document.createElement("article");
      card.classList.add("post-card");

      const category = document.createElement("span");
      category.classList.add("category");
      category.textContent = post.category;

      const heading = document.createElement("h3");
      heading.textContent = post.title;

      const date = document.createElement("p");
      date.classList.add("post-meta");
      date.textContent =
        `Saved ${new Date(post.createdAt).toLocaleDateString()}`;

      const details = document.createElement("details");

      const summary = document.createElement("summary");
      summary.textContent = "Read full post";

      const content = document.createElement("p");
      content.classList.add("post-content");
      content.textContent = post.content;

      details.append(summary, content);

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.textContent = "Delete post";

      deleteButton.addEventListener("click", function () {
        if (!window.confirm("Delete this post?")) {
          return;
        }

        try {
          // Keep every post except the selected one.
          const currentPosts = loadPosts();
          const remainingPosts = currentPosts.filter(function (savedPost) {
            return savedPost.id !== post.id;
          });

          localStorage.setItem(POSTS_KEY, JSON.stringify(remainingPosts));
          window.location.reload();
        } catch (error) {
          dashboardMessage.textContent = "The post could not be deleted.";
          dashboardMessage.className = "form-error";
          console.error(error);
        }
      });

      // Add the content to the card and display it on the Dashboard.
      card.append(category, heading, date, details, deleteButton);
      dashboardPosts.appendChild(card);
    });
  } catch (error) {
    emptyState.hidden = true;
    dashboardMessage.textContent = "Saved posts could not be loaded.";
    dashboardMessage.className = "form-error";

    console.error(error);
  }
}
const homePostList = document.getElementById("post-list");

if (homePostList) {
  try {
    const savedPosts = loadPosts();
    const savedCards = document.createDocumentFragment();

    savedPosts.forEach(function (post) {
      const card = document.createElement("article");
      card.className = "post-card";

      const category = document.createElement("span");
      category.className = "category";
      category.textContent = post.category;

      const heading = document.createElement("h3");
      heading.textContent = post.title;

      const date = document.createElement("p");
      date.className = "post-meta";
      date.textContent =
        `Saved ${new Date(post.createdAt).toLocaleDateString()}`;

      const details = document.createElement("details");

      const summary = document.createElement("summary");
      summary.textContent = "Read full post";

      const content = document.createElement("p");
      content.className = "post-content";
      content.textContent = post.content;

      details.append(summary, content);
      card.append(category, heading, date, details);
      savedCards.appendChild(card);
    });

    // Place your posts above the sample articles.
    homePostList.prepend(savedCards);
  } catch (error) {
    document.getElementById("search-message").textContent =
      "Your saved posts could not be loaded. Sample articles are shown.";
    console.error(error);
  }
}
