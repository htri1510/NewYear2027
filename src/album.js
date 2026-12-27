// ============================================================
// 3D CINEMATIC FLIPPING PHOTO ALBUM CONTROLLER
// Opens a velvet-crimson & gold embossed keepsake album,
// smoothly flips through 5 cherished photos of Mỹ Phúc,
// then closes the cover cinematically into darkness.
// ============================================================

export class AlbumController {
  constructor() {
    this.overlay = document.getElementById('albumOverlay');
    this.book = document.getElementById('albumBook');
    this.cover = document.getElementById('albumCover');
    this.sheets = Array.from(document.querySelectorAll('.album-sheet'));
    this.lastPhaseKey = '';
  }

  show() {
    if (!this.overlay) return;
    this.lastPhaseKey = '';
    this.reset();
    this.overlay.classList.add('active');
  }

  hide() {
    if (!this.overlay) return;
    this.overlay.classList.remove('active');
    this.reset();
  }

  reset() {
    if (!this.book || !this.cover) return;
    this.book.classList.remove('opened', 'closing', 'fade-away');
    this.cover.classList.remove('open');
    this.sheets.forEach((sh) => sh.classList.remove('flipped'));
  }

  /**
   * Drives the album choreography cleanly from timeline progress (0..1).
   *   0.00..0.10: Closed cover fades in gently
   *   0.10..0.22: Front cover opens in 3D, revealing Photo 1
   *   0.22..0.36: Flip sheet 1 -> Photo 2
   *   0.36..0.50: Flip sheet 2 -> Photo 3
   *   0.50..0.64: Flip sheet 3 -> Photo 4
   *   0.64..0.78: Flip sheet 4 -> Photo 5
   *   0.78..0.88: Hold final photo, then gently close pages & cover
   *   0.88..1.00: Closed album glows softly & fades into after-credits
   */
  update(progress) {
    if (!this.overlay || !this.book || !this.cover) return;

    const p = progress;
    if (p >= 0.10 && p < 0.80) {
      this.book.classList.add('opened');
      this.cover.classList.add('open');
    } else if (p >= 0.80) {
      this.cover.classList.remove('open');
      this.book.classList.remove('opened');
      this.book.classList.add('closing');
    }

    // Flip leaves sequentially (sheet index 0 = top leaf -> sheet index 3 = 4th leaf)
    const flipTimes = [0.24, 0.38, 0.52, 0.66];
    this.sheets.forEach((sh, i) => {
      if (p >= flipTimes[i] && p < 0.80) {
        sh.classList.add('flipped');
      } else if (p < flipTimes[i] || p >= 0.80) {
        sh.classList.remove('flipped');
      }
    });

    if (p >= 0.90) {
      this.book.classList.add('fade-away');
    } else {
      this.book.classList.remove('fade-away');
    }
  }
}
