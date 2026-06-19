# SoleSphere Footwear

Modern responsive shoe retailer landing page built with vanilla HTML, CSS, JavaScript, and a JavaScript/MySQL backend integration.

## Features

- Professional landing page with hero, offers, brand rooms, product grid, testimonials, checkout, and admin overview.
- Brand sections for Nike, Adidas, Puma, Reebok, Campus, Sega, Nivia, New Balance, Woodland, and more.
- Category coverage for sneakers, running, football, badminton, casual, training, and outdoor shoes.
- Product cards with image, brand, price, rating, country-specific sizes, wishlist, details, and cart actions.
- Login, register, forgot password, and profile UI.
- Cart, wishlist, secure checkout summary, and delivery options.
- Advanced filters for brand, category, gender, price, color, size system, size, and rating.
- Live search suggestions.
- Product details section with gallery, specs, reviews, and related products.
- MySQL schema for users, products, brands, categories, orders, payments, reviews, inventory, carts, wishlists, and delivery tracking.
- Admin API and dashboard summary surface.

## Run The Frontend Only

Open `index.html` in a browser. The storefront works with seeded in-browser product data and local storage for cart, wishlist, and profile demo state.

## Run With MySQL Backend

1. Create the database and seed data:

```sql
SOURCE database/schema.sql;
```

2. Copy `.env.example` to `.env` and update your MySQL credentials.

3. Install dependencies and start the server:

```bash
npm install
npm start
```

4. Open:

```text
http://localhost:3000
```

The included demo passwords in `database/schema.sql` use the same hash value for seeded users. Replace them before production use.

## API Highlights

- `GET /api/products`
- `GET /api/products/:slug`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/forgot-password`
- `POST /api/wishlist`
- `POST /api/orders`
- `GET /api/admin/summary`

## Production Notes

Use HTTPS, a strong `JWT_SECRET`, a real payment provider, server-side validation for every checkout field, rate limits for auth routes, and transactional inventory checks before accepting payment.
