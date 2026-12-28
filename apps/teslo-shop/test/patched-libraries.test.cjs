const { test } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

test('patched SDK and client library exports load without contacting a provider', async () => {
  const { v2: cloudinary } = require('cloudinary');
  assert.equal(typeof cloudinary.uploader.upload, 'function');
  assert.equal(typeof cloudinary.uploader.destroy, 'function');
  const paypal = require('@paypal/react-paypal-js');
  assert.equal(typeof paypal.PayPalScriptProvider, 'function');
  assert.equal(typeof paypal.PayPalButtons, 'function');
  assert.equal(typeof paypal.usePayPalScriptReducer, 'function');
  const { Swiper, SwiperSlide } = await import('swiper/react');
  const { Navigation, Pagination, Thumbs, FreeMode, Autoplay } = await import('swiper/modules');
  const html = renderToStaticMarkup(React.createElement(Swiper, { modules: [Navigation, Pagination, Thumbs, FreeMode, Autoplay] }, React.createElement(SwiperSlide, null, 'Fixture slide')));
  assert.match(html, /swiper-slide/);
  assert.match(html, /Fixture slide/);
});
