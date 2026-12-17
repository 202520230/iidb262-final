const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

/* ========================================
   사진 클릭 전환
   ======================================== */

document.querySelectorAll(".swap").forEach((button) => {
  button.addEventListener("click", () => {
    const selected = button.classList.toggle("selected");

    button.setAttribute("aria-pressed", String(selected));

    button.querySelector(".swap-status").textContent = selected
      ? "원래 모습 보기 −"
      : "다른 모습 보기 +";
  });
});

/* ========================================
   스크롤 등장 효과
   ======================================== */

if ("IntersectionObserver" in window && !motionPreference.matches) {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08 },
  );

  document.querySelectorAll(".reveal").forEach((element) => {
    element.classList.add("ready");
    revealObserver.observe(element);
  });
}

/* ========================================
   스크롤 사진·문구 전환
   ======================================== */

const story = document.querySelector(".scroll-story");
const steps = [...document.querySelectorAll(".story-step")];
const storyImage = document.querySelector(".story-image");
const storyHeading = document.querySelector("#story-title");
const storyCaption = document.querySelector(".story-caption");
const storyProgress = document.querySelector(".story-progress span");

const descriptions = {
  "ocean-mix": "물고기와 비닐, 포장재가 함께 떠 있는 바닷속",
  "ocean-ribbons": "수면 아래 떠 있는 포장재와 길게 늘어진 쓰레기",
  fragment: "자루 안에 모인 작은 플라스틱 조각",
};

let currentScene = -1;

function updateStory() {
  const middle = window.innerHeight * 0.5;
  let nextScene = 0;

  steps.forEach((step, index) => {
    if (step.getBoundingClientRect().top <= middle) {
      nextScene = index;
    }
  });

  if (nextScene !== currentScene) {
    currentScene = nextScene;

    const data = steps[nextScene].dataset;

    storyImage.src = `./images/${data.image}.webp`;
    storyImage.alt = descriptions[data.image];

    storyHeading.replaceChildren();

    data.title.split("|").forEach((line, index) => {
      if (index > 0) {
        storyHeading.append(document.createElement("br"));
      }

      storyHeading.append(document.createTextNode(line));
    });

    storyCaption.textContent = data.caption;
  }

  const rect = story.getBoundingClientRect();
  const scrollableHeight = Math.max(1, rect.height - window.innerHeight);
  const fraction = Math.max(0, Math.min(1, -rect.top / scrollableHeight));

  storyProgress.style.width = `${fraction * 100}%`;
}

steps.forEach((step) => {
  const preload = new Image();
  preload.src = `./images/${step.dataset.image}.webp`;
});

/* ========================================
   첫 화면 전환용 물방울
   ======================================== */

const hero = document.querySelector(".hero");
const bubbleLayer = document.querySelector(".bubble-transition");

let bubblesArmed = true;
let previousScroll = window.scrollY;
let lastBurst = -Infinity;

function createBubbleBurst() {
  if (motionPreference.matches || !bubbleLayer || !Element.prototype.animate) {
    return;
  }

  const now = performance.now();

  if (now - lastBurst < 2200) return;
  lastBurst = now;

  const count = window.innerWidth < 640 ? 20 : 36;

  for (let i = 0; i < count; i++) {
    const bubble = document.createElement("span");
    bubble.className = "transition-bubble";

    const size = 10 + Math.random() * 62;
    const drift = (Math.random() - 0.5) * 170;
    const travel = window.innerHeight + 260;

    bubble.style.setProperty("--bubble-left", `${Math.random() * 100}%`);
    bubble.style.setProperty("--bubble-size", `${size}px`);

    bubbleLayer.append(bubble);

    const animation = bubble.animate(
      [
        {
          transform: "translate3d(0, 0, 0) scale(0.65)",
          opacity: 0,
        },
        {
          offset: 0.15,
          opacity: 0.7,
        },
        {
          offset: 0.75,
          opacity: 0.5,
        },
        {
          transform: `translate3d(${drift}px, -${travel}px, 0) scale(1.12)`,
          opacity: 0,
        },
      ],
      {
        duration: 1250 + Math.random() * 1150,
        delay: Math.random() * 380,
        easing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
        fill: "both",
      },
    );

    animation.onfinish = () => bubble.remove();
    animation.oncancel = () => bubble.remove();
  }
}

function updateBubbles() {
  const currentScroll = window.scrollY;
  const goingDown = currentScroll > previousScroll;

  if (currentScroll < 40) {
    bubblesArmed = true;
  }

  if (hero) {
    const heroBottom = hero.getBoundingClientRect().bottom;

    if (
      bubblesArmed &&
      goingDown &&
      heroBottom < window.innerHeight * 0.72 &&
      heroBottom > 0
    ) {
      createBubbleBurst();
      bubblesArmed = false;
    }
  }

  previousScroll = currentScroll;
}

/* ========================================
   스크롤·크기 변경 처리를 프레임당 한 번으로 통합
   ======================================== */

let framePending = false;

function updatePage() {
  framePending = false;

  if (
    story &&
    steps.length &&
    storyImage &&
    storyHeading &&
    storyCaption &&
    storyProgress
  ) {
    updateStory();
  }

  updateBubbles();
}

function scheduleUpdate() {
  if (framePending) return;

  framePending = true;
  requestAnimationFrame(updatePage);
}

window.addEventListener("scroll", scheduleUpdate, {
  passive: true,
});
window.addEventListener("resize", scheduleUpdate);
window.addEventListener("pageshow", scheduleUpdate);

motionPreference.addEventListener("change", () => {
  if (!motionPreference.matches || !bubbleLayer) return;

  bubbleLayer
    .getAnimations({ subtree: true })
    .forEach((animation) => animation.cancel());

  bubbleLayer.replaceChildren();
});

updatePage();
