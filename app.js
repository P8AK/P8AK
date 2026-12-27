// Copy the email address, for visitors without a mail app set up.
const copyButton = document.getElementById('copy-email');

if (copyButton && navigator.clipboard) {
  const label = copyButton.textContent;
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copyButton.dataset.email);
      copyButton.textContent = 'Copied';
    } catch {
      copyButton.textContent = copyButton.dataset.email;
    }
    setTimeout(() => { copyButton.textContent = label; }, 2500);
  });
}
