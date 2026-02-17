let handler = null;

export const setMessageHandler = (fn) => {
  handler = fn;
};

export const showMessage = ({ title, message, buttons, options } = {}) => {
  const safeTitle = title || "Message";
  const safeMessage = message || "";
  if (handler) {
    handler({ title: safeTitle, message: safeMessage, buttons, options });
  } else {
    console.log(`[Message] ${safeTitle}: ${safeMessage}`);
  }
};

export const showError = (message, title = "Error") => {
  showMessage({ title, message });
};
