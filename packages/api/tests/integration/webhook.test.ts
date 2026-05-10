import request from 'supertest';
import app from '../../src/app';

describe('Webhook routes', () => {
  it('POST /api/v1/webhooks/sms/events returns 200 and accepted payload', async () => {
    const payload = {
      event: 'delivered',
      phone: '+15551234567',
      campaign_id: 'test-campaign',
      contact_id: 'test-contact',
    };

    const res = await request(app)
      .post('/api/v1/webhooks/sms/events')
      .send(payload)
      .set('Accept', 'application/json');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ received: true, count: 1 });
  });

  it('POST /api/v1/webhooks/email/events returns 200 for an email event payload', async () => {
    const payload = {
      event: 'delivered',
      email: 'test@example.com',
      campaign_id: 'test-campaign',
      contact_id: 'test-contact',
    };

    const res = await request(app)
      .post('/api/v1/webhooks/email/events')
      .send(payload)
      .set('Accept', 'application/json');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ received: true, count: 1 });
  });
});
