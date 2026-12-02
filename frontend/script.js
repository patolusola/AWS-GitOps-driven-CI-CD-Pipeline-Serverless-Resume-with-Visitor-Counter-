// ================== CONFIG ================== //
const apiURL = "https://uqfhs7qggjdnlilzl5t2cl7qey0bahis.lambda-url.us-east-1.on.aws/";
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(pointer: fine)").matches;
const $ = (id) => document.getElementById(id);

// ================== THEME TOGGLE ================== //
const root = document.documentElement;
$("theme-toggle").addEventListener("click", toggleTheme);
function toggleTheme() {
    const next = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
    return next;
}

// ================== ROTATING HEADLINE ================== //
const words = ["serverless systems", "CI/CD pipelines", "things that scale to zero", "infra as code", "zero-click deploys"];
const rotator = $("rotator");
if (!reduceMotion && rotator) {
    let w = 0;
    setInterval(() => {
        rotator.classList.add("out");
        setTimeout(() => {
            w = (w + 1) % words.length;
            rotator.textContent = words[w];
            rotator.classList.remove("out");
        }, 350);
    }, 2600);
}

// ================== SCROLL REVEAL ================== //
const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
}, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
document.querySelectorAll(".reveal").forEach((el, i) => {
    el.style.transitionDelay = (i % 4) * 70 + "ms"; // little stagger
    io.observe(el);
});

// ================== CURSOR SPOTLIGHT + CARD TILT ================== //
if (finePointer && !reduceMotion) {
    let raf = 0, mx = 0, my = 0;
    addEventListener("pointermove", (e) => {
        mx = e.clientX; my = e.clientY;
        if (!raf) raf = requestAnimationFrame(() => {
            root.style.setProperty("--mx", mx + "px");
            root.style.setProperty("--my", my + "px");
            raf = 0;
        });
    }, { passive: true });

    document.querySelectorAll(".project-card").forEach((card) => {
        card.addEventListener("pointermove", (e) => {
            const r = card.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
            card.style.setProperty("--ry", (x - 0.5) * 8 + "deg");
            card.style.setProperty("--rx", (0.5 - y) * 8 + "deg");
            card.style.setProperty("--px", x * 100 + "%");
            card.style.setProperty("--py", y * 100 + "%");
        });
        card.addEventListener("pointerleave", () => {
            card.style.setProperty("--rx", "0deg");
            card.style.setProperty("--ry", "0deg");
        });
    });
}

// ================== VISITOR COUNTER ================== //
// One request per page load (each GET increments the count), shared with the terminal.
const countEl = $("visitor-count");
const visitorPromise = fetch(apiURL)
    .then((r) => r.json())
    .then((data) => Number(data.visit_count))
    .catch(() => null);

const footerObserver = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return;
    footerObserver.disconnect();
    const n = await visitorPromise;
    if (n === null || isNaN(n)) { countEl.textContent = "?"; return; }
    if (reduceMotion) { countEl.textContent = n.toLocaleString(); return; }
    const start = performance.now(), dur = 1200;
    (function tick(t) {
        const p = Math.min((t - start) / dur, 1);
        countEl.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))).toLocaleString();
        if (p < 1) requestAnimationFrame(tick);
    })(start);
});
footerObserver.observe(countEl);

// ================== INTERACTIVE TERMINAL ================== //
const body = $("term-body"), form = $("term-form"), input = $("term-cmd");
const history = []; let hIndex = 0; let booting = true;

const projects = [
    ["Serverless Image Processing & AI Pipeline", "https://d1mgg50yc8h5p3.cloudfront.net/"],
    ["Zero-Touch AWS GitOps & CI/CD Pipeline", "https://github.com/patolusola/AWS-GitOps-driven-CI-CD-Pipeline-Serverless-Resume-with-Visitor-Counter-"],
    ["Volunteer & Shift Management App", "https://d1ue1aryz7nwkm.cloudfront.net/"],
    ["Cloud Cost Guardrails & Alerting (building)", null],
];

function print(text, cls) {
    const line = document.createElement("div");
    if (cls) line.className = cls;
    line.innerHTML = text;
    body.appendChild(line);
    body.scrollTop = body.scrollHeight;
}
const go = (id) => document.getElementById(id).scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });

const commands = {
    help: () => print(
`<span class="info">Available commands:</span>
  whoami      who is PAT?
  skills      the toolbox
  projects    list projects  (try: open 1)
  open &lt;n&gt;    launch project n
  cv          download my CV
  contact     jump to the contact form
  socials     LinkedIn + GitHub
  visitors    live count from DynamoDB
  theme       flip light/dark
  clear       wipe the screen
  <span class="dim">...and maybe a secret or two</span>`),
    whoami: () => print("PAT Olusola. AWS Cloud Engineer, ex-A&amp;R, full-time automator.\nBuilds serverless things that cost $0 when nobody's looking."),
    skills: () => print(`<span class="ok">☁  AWS</span>   Lambda · S3 · DynamoDB · API Gateway · CloudFront · SQS · SNS · SES · Rekognition
<span class="ok">⚙  IaC</span>   Terraform
<span class="ok">🚀 CI/CD</span> GitHub Actions · OIDC · GitOps
<span class="ok">📦 Ops</span>   Docker · Kubernetes · Linux
<span class="ok">🐍 Code</span>  Python · JavaScript · HTML/CSS`),
    projects: () => print(projects.map((p, i) => `  [${i + 1}] ${p[0]}`).join("\n") + `\n<span class="dim">type "open 1" to launch one</span>`),
    open: (arg) => {
        const p = projects[Number(arg) - 1];
        if (!p) return print(`usage: open &lt;1-${projects.length}&gt;`, "warn");
        if (!p[1]) return print("🚧 still deploying... check back soon!", "warn");
        print(`Opening ${p[0]}...`, "ok");
        window.open(p[1], "_blank", "noopener");
    },
    cv: () => { print("📄 Fetching PAT_Olusola_CV.pdf ...", "ok"); const a = document.createElement("a"); a.href = "PAT_Olusola_CV.pdf"; a.download = ""; a.click(); },
    contact: () => { print("Scrolling to contact form ↓", "ok"); go("contact-form"); setTimeout(() => $("contact-name").focus({ preventScroll: true }), 700); },
    socials: () => print('<a href="https://www.linkedin.com/in/patolusola/" target="_blank" rel="noopener">linkedin.com/in/patolusola</a>\n<a href="https://github.com/patolusola" target="_blank" rel="noopener">github.com/patolusola</a>'),
    visitors: async () => {
        print("Querying DynamoDB...", "dim");
        const n = await visitorPromise;
        print(n === null ? "Lambda didn't answer. Try again later." : `You are visitor #${n.toLocaleString()} 🎉`, n === null ? "warn" : "ok");
    },
    theme: () => print(`Switched to ${toggleTheme()} mode.`, "ok"),
    clear: () => { body.innerHTML = ""; },
    ls: () => print("about.txt  projects/  cv.pdf  secrets/"),
    "cat": (arg) => arg === "about.txt" ? commands.whoami() : print(`cat: ${arg || ""}: try "cat about.txt"`, "warn"),
    "cd": (arg) => print(arg === "secrets" || arg === "secrets/" ? "Permission denied. Nice try though 😏" : "You're already where the good stuff is.", "warn"),
    sudo: (arg) => {
        if (arg && arg.includes("hire")) {
            print("[sudo] password for recruiter: ********", "dim");
            print("✅ Access granted. Excellent decision. Taking you to the contact form...", "ok");
            confetti();
            setTimeout(() => go("contact-form"), 900);
        } else print("Only one sudo command works here. Hint: sudo hire-pat", "warn");
    },
    "rm": () => print("Whoa! Not on my infrastructure. 🛑", "warn"),
    exit: () => print("There is no escape. Only more cloud. ☁️", "dim"),
    deploy: () => { print("terraform apply -auto-approve", "cmd"); setTimeout(() => print("Apply complete! Resources: 1 smile added. 😄", "ok"), 500); },
};

function run(raw) {
    const line = raw.trim();
    if (!line) return;
    history.push(line); hIndex = history.length;
    print(escapeHTML(line), "cmd");
    const [cmd, ...rest] = line.split(/\s+/);
    const fn = commands[cmd.toLowerCase()];
    fn ? fn(rest.join(" ")) : print(`command not found: ${escapeHTML(cmd)}. Type <b>help</b>.`, "warn");
}
function escapeHTML(s) { return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (booting) finishBoot();
    run(input.value);
    input.value = "";
});
input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" && hIndex > 0) { input.value = history[--hIndex]; e.preventDefault(); }
    else if (e.key === "ArrowDown") { hIndex = Math.min(hIndex + 1, history.length); input.value = history[hIndex] || ""; e.preventDefault(); }
    else if (e.key === "Tab") {
        e.preventDefault();
        const match = Object.keys(commands).find((c) => c.startsWith(input.value.trim()));
        if (match && input.value.trim()) input.value = match + " ";
    }
});
$("terminal").addEventListener("click", (e) => { if (e.target.tagName !== "A") input.focus({ preventScroll: true }); });

// Boot sequence: "deploys" the portfolio, then hands over to the visitor
const bootLines = [
    ["terraform apply -target=module.portfolio", "cmd", 0],
    ["+ aws_s3_bucket.portfolio ............ created", "add", 500],
    ["+ aws_cloudfront_distribution.cdn .... created", "add", 350],
    ["+ aws_lambda_function.visitor_counter  created", "add", 350],
    ["+ aws_dynamodb_table.visits .......... created", "add", 350],
    ["Apply complete! Resources: 4 added, 0 changed, 0 destroyed.", "ok", 450],
    ["", "", 250],
    ['Welcome 👋  Type <b>help</b> to explore, or try <b>sudo hire-pat</b>', "info", 200],
];
let bootTimers = [];
function boot() {
    if (reduceMotion) return finishBoot();
    let t = 300;
    bootLines.forEach(([text, cls, delay]) => {
        t += delay;
        bootTimers.push(setTimeout(() => print(text || "&nbsp;", cls), t));
    });
    bootTimers.push(setTimeout(() => { booting = false; }, t));
}
function finishBoot() {
    if (!booting) return;
    bootTimers.forEach(clearTimeout);
    body.innerHTML = "";
    bootLines.forEach(([text, cls]) => print(text || "&nbsp;", cls));
    booting = false;
}
boot();

// Press "/" anywhere to jump into the terminal
addEventListener("keydown", (e) => {
    if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
        e.preventDefault();
        $("terminal").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
        input.focus({ preventScroll: true });
    }
});

// ================== CONFETTI (tiny, no library) ================== //
function confetti() {
    if (reduceMotion) return;
    const colors = ["#38bdf8", "#f472b6", "#fb923c", "#4ade80", "#facc15"];
    for (let i = 0; i < 60; i++) {
        const c = document.createElement("i");
        c.className = "confetti";
        c.style.left = Math.random() * 100 + "vw";
        c.style.background = colors[i % colors.length];
        c.style.setProperty("--dx", (Math.random() - 0.5) * 200 + "px");
        c.style.setProperty("--rot", Math.random() * 720 + "deg");
        c.style.animationDuration = 1.8 + Math.random() * 1.5 + "s";
        c.style.animationDelay = Math.random() * 0.3 + "s";
        document.body.appendChild(c);
        c.addEventListener("animationend", () => c.remove());
    }
}

// ================== CONTACT FORM ================== //
const contactForm = $("portfolio-contact-form");
const formStatus = $("form-status");
const submitBtn = $("submit-btn");

if (contactForm) {
    contactForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        submitBtn.disabled = true;
        submitBtn.textContent = "Launching... 🚀";
        formStatus.textContent = "";
        formStatus.className = "form-status";

        const payload = {
            name: $("contact-name").value,
            email: $("contact-email").value,
            message: $("contact-message").value,
        };

        try {
            const response = await fetch(apiURL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            if (!response.ok) throw new Error("Server error");
            formStatus.classList.add("ok");
            formStatus.textContent = "Message sent! I'll get back to you soon. ✨";
            contactForm.reset();
            confetti();
        } catch (error) {
            formStatus.classList.add("err");
            formStatus.textContent = "Something went wrong. Please try again later.";
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = "Send Message 🚀";
        }
    });
}