import NextLink from 'next/link';
import type { ComponentPropsWithoutRef } from 'react';

type SiteLinkProps = ComponentPropsWithoutRef<'a'> & { href: string; prefetch?: boolean };

/**
 * Fast client-side SPA navigation with Next.js <Link> (automatic prefetching, zero full-page reloads)
 * for internal routes, while keeping plain <a> for external URLs, hash jumps, mailto/tel, and downloads.
 */
export default function SiteLink({ href, children, target, download, prefetch, ...props }: SiteLinkProps) {
  const isInternal =
    href.startsWith('/') &&
    !href.startsWith('//') &&
    !href.startsWith('/api/') &&
    target !== '_blank' &&
    !download;

  if (!isInternal) {
    return (
      <a href={href} target={target} download={download} {...props}>
        {children}
      </a>
    );
  }

  return (
    <NextLink href={href} prefetch={prefetch} {...props}>
      {children}
    </NextLink>
  );
}
