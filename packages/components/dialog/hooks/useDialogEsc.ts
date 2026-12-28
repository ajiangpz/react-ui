import { useEffect, useRef, type RefObject } from "react";
import { getOwnedPopupFocusRoots } from "../../utils/popupFocus";

type FocusEntry = {
  node: HTMLElement;
  returnFocus: HTMLElement | null;
};

// Store the element itself, not its ref: refs may already be null when a dialog unmounts.
const dialogStack: FocusEntry[] = [];

function focusedElement(doc: Document): HTMLElement | null {
  const active = doc.activeElement as HTMLElement | null;
  return active && active !== doc.body && active !== doc.documentElement && typeof active.focus === "function"
    ? active
    : null;
}

function tryFocus(node: HTMLElement | null, doc: Document): boolean {
  if (!node?.isConnected || node.ownerDocument !== doc) return false;
  node.focus();
  return doc.activeElement === node;
}

const TAB_TARGETS = "a[href],button,input,select,textarea,[tabindex],[contenteditable=true],summary,iframe";

function focusScopeElements(node: HTMLElement): HTMLElement[] {
  const owned = getOwnedPopupFocusRoots(node);
  if (!owned.length) return Array.from(node.querySelectorAll<HTMLElement>(TAB_TARGETS));

  // Traverse each body portal immediately after its trigger subtree. A native
  // DOM-order Tab across separate roots can otherwise land in an unrelated portal.
  const candidates: HTMLElement[] = [];
  const visited = new Set<Element>();
  const visit = (element: Element) => {
    if (visited.has(element)) return;
    visited.add(element);
    if (element !== node && element.matches(TAB_TARGETS)) candidates.push(element as HTMLElement);
    Array.from(element.children).forEach(visit);
    owned.filter(({ trigger }) => trigger === element).forEach(({ popup }) => visit(popup));
  };
  visit(node);
  return candidates;
}

function containsInFocusScope(node: HTMLElement, target: HTMLElement): boolean {
  return node.contains(target) || getOwnedPopupFocusRoots(node).some(({ popup }) => popup.contains(target));
}

function tabbableElements(node: HTMLElement, reverse: boolean): HTMLElement[] {
  const win = node.ownerDocument.defaultView;
  if (!win) return [];
  const candidates = focusScopeElements(node)
    .filter((element) => {
      if (element.tabIndex < 0 || element.matches(":disabled") || element.closest("[inert], [hidden]")) return false;
      if (element.matches("input[type=hidden]")) return false;
      for (let ancestor: HTMLElement | null = element; ancestor; ancestor = ancestor.parentElement) {
        if (win.getComputedStyle(ancestor).display === "none") return false;
      }
      const visibility = win.getComputedStyle(element).visibility;
      return visibility !== "hidden" && visibility !== "collapse";
    })
    // Positive tabindex values precede normal DOM order, as in native Tab navigation.
    .sort((a, b) => (a.tabIndex || Infinity) - (b.tabIndex || Infinity));

  // A radio group represents one Tab stop. Without this, a trailing unchecked
  // radio would incorrectly appear to be the last focusable control.
  return candidates.filter((element) => {
    if (!element.matches("input[type=radio]")) return true;
    const radio = element as HTMLInputElement;
    if (!radio.name) return true;
    const group = candidates.filter((candidate) => {
      const input = candidate as HTMLInputElement;
      return input.matches("input[type=radio]") && input.name === radio.name && input.form === radio.form;
    }) as HTMLInputElement[];
    const selected = group.find((input) => input.checked)
      ?? group.find((input) => input === node.ownerDocument.activeElement)
      ?? group[reverse ? group.length - 1 : 0];
    return radio === selected;
  });
}

const useDialogEsc = (visible: boolean | undefined, dialog: RefObject<HTMLElement | null>, modal = false) => {
  const modalRef = useRef(modal);
  modalRef.current = modal;
  useEffect(() => {
    const node = dialog.current;
    if (!visible || !node) return;

    const doc = node.ownerDocument;
    const entry: FocusEntry = { node, returnFocus: focusedElement(doc) };
    dialogStack.push(entry);
    node.focus();

    const onTab = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || event.defaultPrevented || !modalRef.current) return;
      const top = [...dialogStack].reverse().find((item) => item.node.ownerDocument === doc && item.node.isConnected);
      if (top !== entry) return;

      const tabbable = tabbableElements(node, event.shiftKey);
      const active = doc.activeElement as HTMLElement | null;
      const focusIndex = active ? tabbable.indexOf(active) : -1;
      const atBoundary = event.shiftKey ? focusIndex <= 0 : focusIndex === tabbable.length - 1 || focusIndex === -1;
      const hasPortaledTarget = tabbable.some((element) => !node.contains(element));
      if (tabbable.length && !atBoundary && !hasPortaledTarget) return;

      event.preventDefault();
      const target = event.shiftKey
        ? tabbable[focusIndex <= 0 ? tabbable.length - 1 : focusIndex - 1]
        : tabbable[focusIndex === tabbable.length - 1 ? 0 : focusIndex + 1];
      if (!tryFocus(target ?? null, doc)) tryFocus(node, doc);
    };
    doc.addEventListener("keydown", onTab);

    return () => {
      doc.removeEventListener("keydown", onTab);
      const index = dialogStack.indexOf(entry);
      if (index === -1) return;

      const isTop = !dialogStack.slice(index + 1).some((item) => item.node.ownerDocument === doc);
      dialogStack.splice(index, 1);

      // If a parent closes before a nested dialog, keep the original external trigger.
      // Otherwise the child would attempt to focus an element in the removed parent.
      dialogStack.forEach((item) => {
        if (item.returnFocus && containsInFocusScope(node, item.returnFocus)) {
          item.returnFocus = entry.returnFocus;
        }
      });

      // Closing a covered dialog must not steal focus from another active dialog.
      if (!isTop) return;
      const active = focusedElement(doc);
      // Non-modal dialogs permit outside interaction; preserve deliberate outside focus.
      if (active && !containsInFocusScope(node, active)) return;

      const previous = [...dialogStack].reverse().find((item) => item.node.ownerDocument === doc && item.node.isConnected);
      const target = entry.returnFocus;
      if (target && !containsInFocusScope(node, target) && tryFocus(target, doc)) return;
      if (previous) tryFocus(previous.node, doc);
    };
  }, [visible, dialog]);
};

export default useDialogEsc;
