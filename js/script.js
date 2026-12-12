const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");

if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
    navToggle.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
  });

  navLinks.addEventListener("click", (event) => {
    if (event.target.closest(".nav-link")) {
      navLinks.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.setAttribute("aria-label", "Open navigation menu");
    }
  });
}

const year = document.querySelector("#current-year");
if (year) {
  year.textContent = new Date().getFullYear();
}

const fadeElements = document.querySelectorAll(".fade-in");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  fadeElements.forEach((element) => observer.observe(element));
} else {
  fadeElements.forEach((element) => element.classList.add("visible"));
}

const projects = [
  {
    title: "Project 1: Logic Gates",
    subtitle: "Exploring the foundations of digital technology",
    image: "images/project1-logic-gates.png",
    description: "In this project, we worked with logic gates, the building blocks of every computer. We built the AND, OR, and NOT functions, demonstrated how each one works in practice, and presented the whole process in a video. It gave me a much deeper understanding of how computers \"think\" at the most basic level.",
    keywords: ["Digital Logic", "Electronics", "Video Presentation"],
    video: "https://youtu.be/BTTOi6TbfEY"
  },
  {
    title: "Project 2: Hour of Code, Teaching Kids to Code",
    subtitle: "A first step for future programmers",
    image: "images/project2-hour-of-code.png",
    description: "As part of the global Hour of Code initiative, we visited a school to introduce students to programming in a fun way. We taught the \"Bug Arena\" lesson on Microsoft MakeCode Arcade, where the kids learned basic coding concepts by building their own games. For me, the best part was seeing the kids light up when their games came to life.",
    keywords: ["Education", "Volunteering", "MakeCode Arcade", "Teamwork"],
    video: "https://youtu.be/02R-aJSMtaw"
  },
  {
    title: "Project 3: Line-Following Robot",
    subtitle: "Turning code into motion",
    image: "images/project3-robotics.png",
    description: "For our robotics project, we wrote a JavaScript program for a pre-built robot so it could follow a given line on its own. Along the way, we learned how to work with sensor data and control the robot's movement precisely. Watching my code make a real object move was an amazing experience.",
    keywords: ["JavaScript", "Robotics", "Sensors"],
    video: "https://youtu.be/pn-tq0B8htY"
  }
];

const projectModal = document.querySelector(".project-modal");
let projectIndex = 0;

function showProject(index, direction) {
  if (!projectModal) return;
  projectIndex = (index + projects.length) % projects.length;
  const project = projects[projectIndex];
  const card = document.querySelector(".project-modal-card");
  card.classList.remove("project-slide-left", "project-slide-right");
  if (direction) card.classList.add(direction === "next" ? "project-slide-left" : "project-slide-right");
  document.querySelector("#project-modal-image").src = project.image;
  document.querySelector("#project-modal-image").alt = project.title;
  document.querySelector("#project-modal-title").textContent = project.title;
  document.querySelector(".project-modal-subtitle").textContent = project.subtitle;
  document.querySelector(".project-modal-description").textContent = project.description;
  document.querySelector(".project-modal-pills").innerHTML = project.keywords.map((keyword) => `<span>${keyword}</span>`).join("");
  document.querySelector(".video-button").href = project.video;
  projectModal.classList.add("open");
  projectModal.setAttribute("aria-hidden", "false");
  setTimeout(() => card.classList.remove("project-slide-left", "project-slide-right"), 420);
}

function closeProjectModal() {
  if (!projectModal) return;
  projectModal.classList.remove("open");
  projectModal.setAttribute("aria-hidden", "true");
}

if (projectModal) {
  document.querySelectorAll(".project-card").forEach((card) => {
    const open = () => showProject(Number(card.dataset.project), "open");
    card.addEventListener("click", open);
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open();
      }
    });
  });
  document.querySelector(".project-modal-close").addEventListener("click", closeProjectModal);
  document.querySelector(".project-modal-prev").addEventListener("click", () => showProject(projectIndex - 1, "prev"));
  document.querySelector(".project-modal-next").addEventListener("click", () => showProject(projectIndex + 1, "next"));
  projectModal.addEventListener("click", (event) => {
    if (event.target === projectModal) closeProjectModal();
  });
  window.addEventListener("keydown", (event) => {
    if (!projectModal.classList.contains("open")) return;
    if (event.key === "Escape") closeProjectModal();
    if (event.key === "ArrowLeft") showProject(projectIndex - 1, "prev");
    if (event.key === "ArrowRight") showProject(projectIndex + 1, "next");
  });
}

const emailAddress = (() => {
  const parts = ["mammada776", "gmail", "com"];
  return `${parts[0]}@${parts[1]}.${parts[2]}`;
})();
const emailSend = document.querySelector("#email-send");
const emailAddressText = document.querySelector("#email-address");
if (emailSend && emailAddressText) {
  emailAddressText.textContent = emailAddress;
  emailSend.href = `mailto:${emailAddress}`;
  document.querySelector("#email-copy").addEventListener("click", async (event) => {
    try {
      await navigator.clipboard.writeText(emailAddress);
      event.currentTarget.textContent = "Copied!";
    } catch {
      event.currentTarget.textContent = "Copy unavailable";
    }
  });
}
