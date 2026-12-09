import { cloneElement } from 'react';
import type { AnchorHTMLAttributes, CSSProperties, ReactElement, Ref, SyntheticEvent } from 'react';
import { cx } from './cx';

/** What Halo hands to the element you render: its classes, data attributes, aria, content, ref and handlers. */
export type RenderLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { ref?: Ref<HTMLAnchorElement> } & Record<`data-${string}`, string | undefined>;

/**
 * The element a link renders as, for a router's own link: `render={<Link href="/settings" />}`.
 * Halo merges its classes, aria attributes, content, ref and handlers into it.
 * Or a function, which gets those props and returns the element: `render={(props) => <Link to="/settings" {...props} />}`.
 */
export type RenderLink = ReactElement | ((props: RenderLinkProps) => ReactElement);

type Handler = ((event: SyntheticEvent) => void) | undefined;

/** Runs both handlers: the element's own first, then Halo's, unless the element's prevented the default. */
function compose(own: Handler, ours: Handler): Handler {
  if (!own) return ours;
  if (!ours) return own;
  return (event) => {
    own(event);
    if (!event.defaultPrevented) ours(event);
  };
}

function mergeRefs<T>(...refs: (Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as { current: T | null }).current = node;
    }
  };
}

/**
 * Renders `render` with Halo's props merged in. The element's own props win, except that classes join,
 * styles merge, handlers run in turn, refs both get the node and the content is always Halo's.
 */
export function renderLink(render: RenderLink, props: RenderLinkProps): ReactElement {
  if (typeof render === 'function') return render(props);
  const own = render.props as RenderLinkProps;
  // React 19 keeps the ref in props; React 18 keeps it on the element
  const ownRef = own.ref ?? (render as unknown as { ref?: Ref<HTMLAnchorElement> }).ref;
  const merged: Record<string, unknown> = { ...props, ...own };
  for (const key of Object.keys(merged)) {
    if (/^on[A-Z]/.test(key)) merged[key] = compose(own[key as keyof RenderLinkProps] as Handler, props[key as keyof RenderLinkProps] as Handler);
  }
  merged.className = cx(props.className, own.className) || undefined;
  merged.style = { ...(props.style as CSSProperties), ...(own.style as CSSProperties) };
  merged.children = props.children;
  merged.ref = mergeRefs(props.ref, ownRef);
  return cloneElement(render, merged);
}
