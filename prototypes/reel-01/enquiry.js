const enquiries = [];
const vehicleRef = document.querySelector("#stock").textContent;
const form = document.querySelector("form");
const message = document.querySelector("#message");
const error = document.querySelector("#error");
const save = form.querySelector('[type="submit"]');
const questions = form.querySelector(".questions");

document.querySelector("#reference").textContent = vehicleRef;
save.disabled = false;

function clearError() {
  message.removeAttribute("aria-invalid");
  error.textContent = "";
}

message.addEventListener("input", clearError);
for (const button of questions.querySelectorAll("button")) {
  button.addEventListener("click", () => {
    message.value = button.dataset.question;
    clearError();
    message.focus();
  });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  // This preview accepts a single enquiry per page load, including keyboard submits.
  if (enquiries.length) return;

  const text = message.value.trim();
  if (!text) {
    message.setAttribute("aria-invalid", "true");
    error.textContent = "Enter a message or choose a sample question.";
    message.focus();
    return;
  }

  const enquiry = { vehicleRef, message: text };
  enquiries.push(enquiry);
  clearError();
  message.value = enquiry.message;
  message.readOnly = true;
  questions.hidden = true;
  save.disabled = true;
  save.textContent = "Enquiry saved";
  document.querySelector("#count").textContent = `${enquiries.length} local enquiry`;
  document.querySelector("#status").textContent =
    `Saved for ${enquiry.vehicleRef} in this tab until you refresh.`;
});
