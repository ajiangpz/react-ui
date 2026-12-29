type PopupFocusRoot = { popup: HTMLElement; trigger: HTMLElement };

// Only a live Popup can register its overlay. DOM classes and unrelated body
// portals don't grant permission to leave a modal's focus scope.
const popupTriggers = new Map<HTMLElement, () => HTMLElement | null>();

export function registerPopupFocusRoot(popup: HTMLElement, getTrigger: () => HTMLElement | null) {
  popupTriggers.set(popup, getTrigger);
  return () => {
    if (popupTriggers.get(popup) === getTrigger) popupTriggers.delete(popup);
  };
}

export function getOwnedPopupFocusRoots(owner: HTMLElement): PopupFocusRoot[] {
  const roots = new Set<HTMLElement>([owner]);
  const owned: PopupFocusRoot[] = [];
  // A popup trigger may itself be inside another owned popup (e.g. cascades).
  let added = true;
  while (added) {
    added = false;
    for (const [popup, getTrigger] of popupTriggers) {
      if (roots.has(popup) || !popup.isConnected || popup.ownerDocument !== owner.ownerDocument) continue;
      const trigger = getTrigger();
      if (!trigger?.isConnected || ![...roots].some((root) => root.contains(trigger))) continue;
      roots.add(popup);
      owned.push({ popup, trigger });
      added = true;
    }
  }
  return owned;
}
