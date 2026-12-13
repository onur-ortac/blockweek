// RESIZE-01: popover content that the user can resize (Details, block popover).
import { Popover } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';
import type { WindowKind } from '../../domain/schema';
import { resizablePopover } from './styles';
import { useResizableWindow } from './useResizableWindow';

type ContentProps = Omit<ComponentProps<typeof Popover.Content>, 'children' | 'style'>;

export function ResizablePopoverContent({
  kind,
  className = '',
  bodyClassName = '',
  children,
  ...props
}: ContentProps & {
  kind: WindowKind;
  /** Width and other classes of the window; the default size comes from config. */
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  const { attach, style, grip, resized } = useResizableWindow(kind, 'anchored');
  return (
    <Popover.Content
      collisionPadding={8}
      {...props}
      ref={attach}
      style={style}
      data-window={kind}
      data-sheet=""
      data-resized={resized || undefined}
      className={`${resizablePopover} ${className}`}
    >
      <div className={`flex min-h-0 flex-1 flex-col overflow-y-auto p-3 ${bodyClassName}`}>
        {children}
      </div>
      {grip}
    </Popover.Content>
  );
}
