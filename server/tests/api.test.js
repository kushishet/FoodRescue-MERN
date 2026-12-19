const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const app = require('../app');

let server;
let baseUrl;
const TEST_DB_URI = process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/foodrescue_test';

const api = async (path, { method = 'GET', body, token } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

describe('FoodRescue REST API End-to-End Integration', () => {
  let adminToken;
  let donorToken;
  let ngo1Token;
  let ngo2Token;
  let volunteerToken;
  let unassignedVolunteerToken;
  let ngo1Id;
  let donationId;
  let requestId1;
  let requestId2;
  let deliveryId;

  before(async () => {
    await mongoose.connect(TEST_DB_URI);
    await mongoose.connection.dropDatabase();

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
    await new Promise((resolve) => server.close(resolve));
  });

  it('registers restaurant, NGOs, volunteer and blocks public admin registration', async () => {
    const blockedAdmin = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'Bad', email: 'bad@test.com', password: 'Password123!', role: 'admin' },
    });
    assert.equal(blockedAdmin.status, 400);

    const donorRes = await api('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Test Chef',
        email: 'chef@test.com',
        password: 'Password123!',
        role: 'restaurant',
        phone: '+919876543210',
        organizationName: 'Test Kitchen Bengaluru',
        address: '100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038',
        lat: 12.9784,
        lng: 77.6408,
      },
    });
    assert.equal(donorRes.status, 201);
    donorToken = donorRes.data.token;

    const ngo1Res = await api('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'NGO One',
        email: 'ngo1@test.com',
        password: 'Password123!',
        role: 'ngo',
        organizationName: 'Shelter One',
        registrationNumber: 'NGO-KA-001',
        address: '80 Feet Road, Koramangala, Bengaluru, Karnataka 560034',
        lat: 12.9352,
        lng: 77.6245,
      },
    });
    assert.equal(ngo1Res.status, 201);
    ngo1Token = ngo1Res.data.token;
    ngo1Id = ngo1Res.data.user.ngoProfile._id;

    const ngo2Res = await api('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'NGO Two',
        email: 'ngo2@test.com',
        password: 'Password123!',
        role: 'ngo',
        organizationName: 'Shelter Two',
        registrationNumber: 'NGO-KA-002',
        address: '11th Cross, Malleswaram, Bengaluru, Karnataka 560003',
        lat: 13.0035,
        lng: 77.5704,
      },
    });
    assert.equal(ngo2Res.status, 201);
    ngo2Token = ngo2Res.data.token;

    const volRes = await api('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Vol Driver',
        email: 'vol@test.com',
        password: 'Password123!',
        role: 'volunteer',
        phone: '+919876543211',
        vehicleType: 'Van',
      },
    });
    assert.equal(volRes.status, 201);
    volunteerToken = volRes.data.token;

    const otherVolRes = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'Other Vol', email: 'other-vol@test.com', password: 'Password123!', role: 'volunteer', vehicleType: 'Bike' },
    });
    assert.equal(otherVolRes.status, 201);
    unassignedVolunteerToken = otherVolRes.data.token;

    // Create admin directly in DB for verification flow
    const User = require('../models/User');
    await User.create({
      name: 'Admin User',
      email: 'admin@test.com',
      password: 'Password123!',
      role: 'admin',
    });

    const adminLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@test.com', password: 'Password123!' },
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.data.token;
  });

  it('prevents unverified NGOs from requesting donations and allows after admin verification', async () => {
    const prep = new Date(Date.now() - 3600_000).toISOString();
    const exp = new Date(Date.now() + 5 * 3600_000).toISOString();

    const created = await api('/api/donations', {
      method: 'POST',
      token: donorToken,
      body: {
        foodName: 'Surplus Soup Trays',
        category: 'Cooked Meals',
        description: 'Warm vegetable soup',
        quantity: 20,
        quantityUnit: 'servings',
        foodType: 'Veg',
        preparationTime: prep,
        expiryTime: exp,
        pickupAddress: '100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038',
        lat: 12.9784,
        lng: 77.6408,
        allergens: ['None'],
      },
    });
    assert.equal(created.status, 201);
    donationId = created.data.donation._id;

    const publicList = await api('/api/donations');
    const publicDonation = publicList.data.donations.find((item) => item._id === donationId);
    assert.ok(publicDonation);
    assert.equal(publicDonation.location.lat, null);
    assert.equal(publicDonation.location.lng, null);
    assert.equal(publicDonation.pickupAddress, 'Location shared after donation acceptance');
    assert.equal(publicDonation.donor.phone, undefined);
    assert.equal(publicDonation.donor.address, undefined);

    const publicDetail = await api(`/api/donations/${donationId}`);
    assert.equal(publicDetail.data.donation.location.lat, null);
    assert.equal(publicDetail.data.donation.donor.phone, undefined);
    assert.equal(publicDetail.data.donation.pickupAddress, 'Location shared after donation acceptance');

    const donorList = await api('/api/donations', { token: donorToken });
    const donorDonation = donorList.data.donations.find((item) => item._id === donationId);
    assert.equal(donorDonation.location.lat, 12.9784);
    assert.equal(donorDonation.donor.phone, '+919876543210');

    const donorDetail = await api(`/api/donations/${donationId}`, { token: donorToken });
    assert.equal(donorDetail.data.donation.location.lat, 12.9784);
    assert.equal(donorDetail.data.donation.pickupAddress, '100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038');

    // Unverified NGO blocked
    const blockedReq = await api('/api/requests', {
      method: 'POST',
      token: ngo1Token,
      body: { donationId, message: 'Need food' },
    });
    assert.equal(blockedReq.status, 403);

    // Verify both NGOs
    const ngosList = await api('/api/ngos', { token: adminToken });
    assert.equal(ngosList.status, 200);
    for (const ngo of ngosList.data.ngos) {
      const ver = await api(`/api/ngos/${ngo._id}/verify`, { method: 'PATCH', token: adminToken });
      assert.equal(ver.status, 200);
      assert.equal(ver.data.ngo.verificationStatus, 'verified');
    }
    assert.ok(ngo1Id);
  });

  it('rejects expired donation creation and prevents requesting expired donations', async () => {
    const pastPrep = new Date(Date.now() - 7200_000).toISOString();
    const pastExp = new Date(Date.now() - 1000_000).toISOString();

    const badExp = await api('/api/donations', {
      method: 'POST',
      token: donorToken,
      body: {
        foodName: 'Expired Test',
        category: 'Cooked Meals',
        description: 'Old food',
        quantity: 5,
        foodType: 'Veg',
        preparationTime: pastPrep,
        expiryTime: pastExp,
        pickupAddress: '100 Main St',
      },
    });
    assert.equal(badExp.status, 400);
  });

  it('prevents two NGOs from reserving the same donation and completes full delivery lifecycle', async () => {
    const r1 = await api('/api/requests', {
      method: 'POST',
      token: ngo1Token,
      body: { donationId, message: 'NGO 1 requesting' },
    });
    assert.equal(r1.status, 201);
    requestId1 = r1.data.request._id;

    const r2 = await api('/api/requests', {
      method: 'POST',
      token: ngo2Token,
      body: { donationId, message: 'NGO 2 requesting' },
    });
    assert.equal(r2.status, 201);
    requestId2 = r2.data.request._id;

    // Accept NGO 1's request
    const accept1 = await api(`/api/requests/${requestId1}/accept`, {
      method: 'PATCH',
      token: donorToken,
    });
    assert.equal(accept1.status, 200);
    assert.equal(accept1.data.donation.status, 'Reserved');
    deliveryId = accept1.data.delivery._id;

    const acceptedNgoList = await api('/api/donations?status=Reserved', { token: ngo1Token });
    const acceptedNgoDonation = acceptedNgoList.data.donations.find((item) => item._id === donationId);
    assert.equal(acceptedNgoDonation.location.lat, 12.9784);
    assert.equal(acceptedNgoDonation.pickupAddress, '100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038');
    assert.ok(acceptedNgoDonation.donor.phone);

    const unrelatedNgoList = await api('/api/donations?status=Reserved', { token: ngo2Token });
    const unrelatedNgoDonation = unrelatedNgoList.data.donations.find((item) => item._id === donationId);
    assert.equal(unrelatedNgoDonation.location.lat, null);
    assert.equal(unrelatedNgoDonation.donor.phone, undefined);
    assert.equal(unrelatedNgoDonation.pickupAddress, 'Location shared after donation acceptance');

    const acceptedNgoDetail = await api(`/api/donations/${donationId}`, { token: ngo1Token });
    assert.equal(acceptedNgoDetail.data.donation.location.lat, 12.9784);
    assert.ok(acceptedNgoDetail.data.delivery.pickupLocation.lat);

    const unrelatedNgoDetail = await api(`/api/donations/${donationId}`, { token: ngo2Token });
    assert.equal(unrelatedNgoDetail.data.donation.location.lat, null);
    assert.equal(unrelatedNgoDetail.data.delivery.pickupLocation.lat, null);
    assert.equal(unrelatedNgoDetail.data.delivery.volunteer, null);

    const adminDetail = await api(`/api/donations/${donationId}`, { token: adminToken });
    assert.equal(adminDetail.data.donation.location.lat, 12.9784);
    assert.ok(adminDetail.data.delivery.pickupLocation.lat);

    // Trying to accept NGO 2's request must fail
    const accept2 = await api(`/api/requests/${requestId2}/accept`, {
      method: 'PATCH',
      token: donorToken,
    });
    assert.ok(accept2.status === 400 || accept2.status === 409);

    // Volunteer accepts delivery
    const volAccept = await api(`/api/deliveries/${deliveryId}/accept`, {
      method: 'PATCH',
      token: volunteerToken,
    });
    assert.equal(volAccept.status, 200);
    assert.equal(volAccept.data.delivery.status, 'Assigned');

    const authorizedVolunteerDetail = await api(`/api/donations/${donationId}`, { token: volunteerToken });
    assert.equal(authorizedVolunteerDetail.data.donation.location.lat, 12.9784);
    assert.equal(authorizedVolunteerDetail.data.delivery.pickupLocation.lat, 12.9784);
    assert.equal(authorizedVolunteerDetail.data.delivery.pickupAddress, '100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038');
    assert.equal(authorizedVolunteerDetail.data.delivery.volunteer.phone, '+919876543211');

    const unassignedVolunteerList = await api('/api/donations?status=Volunteer%20Assigned', { token: unassignedVolunteerToken });
    const unassignedDonation = unassignedVolunteerList.data.donations.find((item) => item._id === donationId);
    assert.equal(unassignedDonation.location.lat, null);
    assert.equal(unassignedDonation.donor.phone, undefined);

    const unassignedVolunteerDetail = await api(`/api/donations/${donationId}`, { token: unassignedVolunteerToken });
    assert.equal(unassignedVolunteerDetail.data.donation.location.lat, null);
    assert.equal(unassignedVolunteerDetail.data.delivery.pickupLocation.lat, null);
    assert.equal(unassignedVolunteerDetail.data.delivery.volunteer.phone, undefined);

    const adminList = await api('/api/donations?status=Volunteer%20Assigned', { token: adminToken });
    const adminDonation = adminList.data.donations.find((item) => item._id === donationId);
    assert.equal(adminDonation.location.lat, 12.9784);
    assert.ok(adminDonation.donor.phone);

    // Invalid jump Assigned -> Delivered must fail
    const invalidJump = await api(`/api/deliveries/${deliveryId}/status`, {
      method: 'PATCH',
      token: volunteerToken,
      body: { status: 'Delivered' },
    });
    assert.equal(invalidJump.status, 400);

    // Valid transitions: Picked Up -> In Transit -> Delivered
    for (const nextStatus of ['Picked Up', 'In Transit', 'Delivered']) {
      const upd = await api(`/api/deliveries/${deliveryId}/status`, {
        method: 'PATCH',
        token: volunteerToken,
        body: { status: nextStatus },
      });
      assert.equal(upd.status, 200);
      assert.equal(upd.data.delivery.status, nextStatus);
    }

    // NGO confirms receipt -> Completed
    const comp = await api(`/api/donations/${donationId}/complete`, {
      method: 'PATCH',
      token: ngo1Token,
    });
    assert.equal(comp.status, 200);
    assert.equal(comp.data.donation.status, 'Completed');

    // Admin analytics reflects completed donation & meals rescued
    const analytics = await api('/api/admin/analytics', { token: adminToken });
    assert.equal(analytics.status, 200);
    assert.equal(analytics.data.stats.completedDonations, 1);
    assert.equal(analytics.data.stats.estimatedMealsRescued, 20);
  });
});
