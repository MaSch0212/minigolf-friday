/** jsdom has no modal dialogs; this gives it enough of them for a component that opens one. */
export function stubDialogElement() {
  Object.assign(HTMLDialogElement.prototype, {
    showModal(this: HTMLDialogElement) {
      this.open = true;
    },
    close(this: HTMLDialogElement) {
      this.open = false;
    },
  });
}
