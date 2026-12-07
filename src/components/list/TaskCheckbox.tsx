import { Checkbox } from 'radix-ui';
import { Check } from 'lucide-react';
import { focusRing } from '../ui/styles';

export function TaskCheckbox({
  checked,
  onToggle,
  label,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <Checkbox.Root
      checked={checked}
      onCheckedChange={onToggle}
      aria-label={label}
      className={`flex size-4 shrink-0 press items-center justify-center rounded border border-zinc-500 bg-zinc-900 motion-fast data-[state=checked]:border-green-500 data-[state=checked]:bg-green-500 ${focusRing}`}
    >
      <Checkbox.Indicator className="anim-tick">
        <Check className="size-3 text-zinc-950" strokeWidth={3} />
      </Checkbox.Indicator>
    </Checkbox.Root>
  );
}
