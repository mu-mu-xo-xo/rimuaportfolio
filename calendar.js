const preview = document.querySelector('.calendar-dialog');
const previewImage = preview.querySelector('img');
const previewTitle = preview.querySelector('p');

document.querySelector('.calendar-project').addEventListener('click', (event) => {
  const link = event.target.closest('.calendar-grid a');
  if (!link || typeof preview.showModal !== 'function' ||
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

  const thumbnail = link.querySelector('img');
  event.preventDefault();
  previewImage.src = link.href;
  previewImage.alt = thumbnail.alt;
  previewTitle.textContent = thumbnail.alt;
  preview.showModal();
});
