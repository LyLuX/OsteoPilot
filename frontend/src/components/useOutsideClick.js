import { useEffect } from 'react';

export default function useOutsideClick(root, open, setOpen, closeOnPress = false) {
  useEffect(() => {
    if (!open) return undefined;
    const dismiss = (event) => {
      if (root.current && !root.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('click', dismiss, true);
    if (closeOnPress) document.addEventListener('pointerdown', dismiss, true);
    return () => {
      document.removeEventListener('click', dismiss, true);
      if (closeOnPress) document.removeEventListener('pointerdown', dismiss, true);
    };
  }, [root, open, setOpen, closeOnPress]);
}
