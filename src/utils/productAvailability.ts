/**
 * Listing on the site implies the product can be sold unless it is explicitly
 * sold out and preorders are not enabled.
 */
export function assertProductPurchasable(product: {
    name?: string;
    status?: string;
    soldOut?: boolean;
    preorderAvailable?: boolean;
}): { ok: true; isPreorder: boolean } | { ok: false; message: string } {
    if (!product || product.status !== 'active') {
        const name = product?.name ?? 'This product';
        return { ok: false, message: `"${name}" is no longer available` };
    }
    const soldOut = !!product.soldOut;
    const preorder = !!product.preorderAvailable;
    if (soldOut && !preorder) {
        return {
            ok: false,
            message: `"${product.name ?? 'This product'}" is sold out`,
        };
    }
    return { ok: true, isPreorder: preorder };
}
