import { type SileoOptions, sileo } from 'sileo';

type CalmToastKind = 'success' | 'warning' | 'info';

function showCalmToast(
  kind: CalmToastKind,
  title: string,
  description: string,
  duration: number
): void {
  if (typeof window === 'undefined') {
    return;
  }

  const options: SileoOptions = {
    title,
    description,
    duration,
  };

  try {
    sileo.clear();
    if (kind === 'success') {
      sileo.success(options);
    } else if (kind === 'warning') {
      sileo.warning(options);
    } else {
      sileo.info(options);
    }
  } catch {
    // Gracefully skip notifications when the toast viewport is unavailable.
  }
}

export function notifySmartChoice(title: string, description: string): void {
  showCalmToast('success', title, description, 3600);
}

export function notifyGuidance(title: string, description: string): void {
  showCalmToast('warning', title, description, 4000);
}

export function notifyInstruction(title: string, description: string): void {
  showCalmToast('info', title, description, 3800);
}

export function notifyModeChange(title: string, description: string): void {
  showCalmToast('info', title, description, 3000);
}
