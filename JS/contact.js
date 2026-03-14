/* ══════════════════════════════════════════
   contact.js – Contact form validation
══════════════════════════════════════════ */

"use strict";

/* ── Validation rules ── */
const rules = {
  firstName:      { minLen: 2, maxLen: 40, pattern: /^[A-Za-z\u0600-\u06FF ]{2,40}$/, msg: "Enter a valid first name (2-40 letters)." },
  lastName:       { minLen: 2, maxLen: 40, pattern: /^[A-Za-z\u0600-\u06FF\- ]{2,40}$/, msg: "Enter a valid last name (2-40 letters)." },
  email:          { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, maxLen: 100, msg: "Enter a valid email address." },
  mobile:         { pattern: /^[\+]?[0-9\s\-]{9,15}$/, msg: "Enter a valid mobile number (9-15 digits)." },
  dob:            { msg: "Please enter your date of birth." },
  language:       { msg: "Please select a language." },
  contactSubject: { msg: "Please select a message subject." },
  message:        { minLen: 10, maxLen: 500, msg: "Message must be between 10 and 500 characters." }
};

/* ── Validate a single field ── */
function validateField(id) {
  const el  = document.getElementById(id);
  const err = document.getElementById(`${id}Err`);
  if (!el || !err) return true;

  const rule = rules[id];
  if (!rule) return true;

  const val = el.value.trim();
  let ok = true;

  if (!val) {
    ok = false;
  } else {
    if (rule.pattern && !rule.pattern.test(val))                           ok = false;
    if (rule.minLen  !== undefined && val.length < rule.minLen)            ok = false;
    if (rule.maxLen  !== undefined && val.length > rule.maxLen)            ok = false;
  }

  // Special: DOB must be in the past and person must be ≥ 15
  if (id === "dob" && val) {
    const dob  = new Date(val);
    const today = new Date();
    const age   = (today - dob) / (1000 * 60 * 60 * 24 * 365.25);
    if (dob >= today || age < 15 || age > 100) ok = false;
  }

  if (ok) {
    el.classList.remove("error"); el.classList.add("valid");
    err.classList.remove("show");
  } else {
    el.classList.add("error"); el.classList.remove("valid");
    err.classList.add("show");
    if (rule.msg) err.textContent = rule.msg;
  }

  return ok;
}

/* ── Validate gender (radio group) ── */
function validateGender() {
  const radios = document.querySelectorAll("input[name='gender']");
  const err    = document.getElementById("genderErr");
  const checked = [...radios].some(r => r.checked);
  if (err) {
    err.classList.toggle("show", !checked);
  }
  return checked;
}

/* ── Validate agree checkbox ── */
function validateAgree() {
  const el  = document.getElementById("agreeTerms");
  const err = document.getElementById("agreeTermsErr");
  if (!el || !err) return true;
  const ok = el.checked;
  err.classList.toggle("show", !ok);
  return ok;
}

/* ── Validate full form ── */
function validateContactForm() {
  const fields = ["firstName","lastName","email","mobile","dob","language","contactSubject","message"];
  let allValid = true;
  fields.forEach(id => { if (!validateField(id)) allValid = false; });
  if (!validateGender()) allValid = false;
  if (!validateAgree())  allValid = false;
  return allValid;
}

/* ── Character counter for message ── */
function initCharCounter() {
  const textarea  = document.getElementById("message");
  const counter   = document.getElementById("messageCount");
  if (!textarea || !counter) return;

  textarea.addEventListener("input", () => {
    const len = textarea.value.length;
    counter.textContent = `${len} / 500`;
    counter.className   = "char-count";
    if (len >= 500)      counter.classList.add("at-limit");
    else if (len >= 420) counter.classList.add("near-limit");
  });
}

/* ── Sanitize input (basic XSS prevention) ── */
function sanitize(str) {
  if (!str) return "";
  return String(str)
    .replace(/[<>]/g, "")
    .replace(/javascript:/gi, "")
    .replace(/on\w+=/gi, "")
    .trim();
}

/* ── Handle form submission ── */
function handleContactSubmit(e) {
  e.preventDefault();

  if (!validateContactForm()) {
    showToast("Please fix the errors before submitting.", "error");
    // Scroll to first error
    const firstErr = document.querySelector(".form-error.show");
    if (firstErr) firstErr.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  /* Collect & sanitize data */
  const gender = document.querySelector("input[name='gender']:checked")?.value || "";
  const data = {
    firstName:  sanitize(document.getElementById("firstName").value),
    lastName:   sanitize(document.getElementById("lastName").value),
    email:      sanitize(document.getElementById("email").value),
    mobile:     sanitize(document.getElementById("mobile").value),
    dob:        sanitize(document.getElementById("dob").value),
    gender:     sanitize(gender),
    language:   sanitize(document.getElementById("language").value),
    subject:    sanitize(document.getElementById("contactSubject").value),
    message:    sanitize(document.getElementById("message").value),
    submitted:  new Date().toISOString()
  };

  /* In a real app: send to backend via fetch POST */
  console.log("Contact form data (would be sent to backend):", data);

  /* Simulate backend response */
  const form          = document.getElementById("contactForm");
  const successBanner = document.getElementById("successBanner");
  const emailSpan     = document.getElementById("successEmail");

  if (form)          form.style.display = "none";
  if (successBanner) successBanner.classList.add("show");
  if (emailSpan)     emailSpan.textContent = data.email;

  showToast("Message sent successfully!", "success");
}

/* ── Init ── */
document.addEventListener("DOMContentLoaded", () => {
  initCharCounter();

  /* Live validation on each field */
  ["firstName","lastName","email","mobile","dob","language","contactSubject","message"].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("blur",  () => validateField(id));
    el.addEventListener("input", () => {
      // Only show valid on input if field was already touched (has error class)
      if (el.classList.contains("error")) validateField(id);
    });
  });

  document.querySelectorAll("input[name='gender']").forEach(r => {
    r.addEventListener("change", validateGender);
  });

  const agree = document.getElementById("agreeTerms");
  if (agree) agree.addEventListener("change", validateAgree);

  const form = document.getElementById("contactForm");
  if (form) form.addEventListener("submit", handleContactSubmit);
});
