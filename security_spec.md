# Security Specification — Tam's Dream World Firestore Rules

## 1. Data Invariants
1. **Default Deny**: All unmatched paths under `/databases/{database}/documents` are denied for both read and write.
2. **Path Variable Hardening**: Every single-document operation (`get`, `create`, `update`, `delete`) validates its path ID via `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
3. **Catalog Integrity (`/products/{productId}`)**:
   - Public shoppers can only read/list products where `resource.data.isPublished == true`.
   - Only verified admins (`request.auth.token.email_verified == true` and bootstrapped admin email or `/admins/$(uid)`) can create, update, or delete products.
   - All string fields enforce explicit `.size()` bounds; `colorTags` enforces list size `<= 10`; `priceAUD` must be positive (`> 0 && <= 5000`); `stockCount` must be `>= 0 && <= 999`.
4. **Public Settings (`/storeSettings/main`)**:
   - Only document ID `'main'` is publicly readable via `get`; `list` is forbidden; writes require verified admin + strict schema keys + `request.time`.
5. **Order PII Isolation (`/orders/{orderId}`)**:
   - Orders contain customer PII (`customerName`, `customerEmail`, `deliveryAddress`).
   - `get` and `list` are strictly restricted to the owning verified user (`resource.data.userId == request.auth.uid`) or verified admin (`isAdmin()`).
   - `create` requires `incoming().userId == request.auth.uid`, `status == 'new'`, `createdAt == request.time`, `updatedAt == request.time`.
   - Terminal states (`completed`, `cancelled`) cannot be modified by non-admins; `createdAt` and `userId` are immutable.
6. **Admin Registry (`/admins/{uid}`)**:
   - Self-assignment of admin privileges is strictly forbidden. Only verified admins can write `/admins/{uid}`.

## 2. The "Dirty Dozen" Adversarial Payloads (All MUST Return PERMISSION_DENIED)
1. **Unauthenticated Product Create**: Guest attempts to `create` `/products/DC-99` -> DENIED (requires `isAdmin()`).
2. **Unverified Admin Email Spoof**: User with `email == 'jamestuwairua77@gmail.com'` and `email_verified == false` attempts to `update` `/products/DC-01` -> DENIED (`email_verified == true` enforced).
3. **Shadow Field Injection on Product**: Admin sends extra ghost key `isSuperDiscount: true` on `/products/DC-01` -> DENIED (`keys().hasOnly(...)`).
4. **Oversized ID Poisoning**: Request targets `/products/<200-char-junk-id>` -> DENIED (`isValidId` max 128 chars + regex).
5. **Unbounded Array / Tag Flooding**: Admin attempts to write 25 elements into `colorTags` -> DENIED (`colorTags.size() <= 10`).
6. **Negative Price / Value Poisoning**: Admin attempts to set `priceAUD: -50` or `priceAUD: "free"` -> DENIED (type + bounds check in `isValidProduct`).
7. **Unpublished Product Scraping**: Public user queries `/products` without `where('isPublished', '==', true)` or reads draft doc with `isPublished: false` -> DENIED (`resource.data.isPublished == true`).
8. **Cross-User Order PII Read**: Authenticated user B attempts `get` or `list` on user A's `/orders/ord_1` -> DENIED (`resource.data.userId == request.auth.uid || isAdmin()`).
9. **Order Identity Spoofing**: Authenticated user B attempts to `create` `/orders/ord_2` with `userId: 'user_A'` -> DENIED (`incoming().userId == request.auth.uid`).
10. **Client Timestamp Forgery**: Authenticated user attempts to `create` `/orders/ord_3` with backdated `createdAt` (`!= request.time`) -> DENIED (`incoming().createdAt == request.time`).
11. **Terminal Order Tampering**: Non-admin user attempts to `update` an order after `status == 'completed'` -> DENIED (terminal state lock + admin-only update).
12. **Self-Assigned Admin Escalation**: Regular verified user attempts to `create` `/admins/<own-uid>` with `{ role: 'admin' }` -> DENIED (only existing `isAdmin()` can write `/admins`).
