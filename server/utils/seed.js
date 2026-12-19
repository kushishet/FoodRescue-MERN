require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const NGO = require('../models/NGO');
const Donation = require('../models/Donation');
const DonationRequest = require('../models/DonationRequest');
const Delivery = require('../models/Delivery');
const Notification = require('../models/Notification');
const Report = require('../models/Report');

const seed = async () => {
  try {
    await connectDB();

    await Promise.all([
      User.deleteMany({}),
      NGO.deleteMany({}),
      Donation.deleteMany({}),
      DonationRequest.deleteMany({}),
      Delivery.deleteMany({}),
      Notification.deleteMany({}),
      Report.deleteMany({}),
    ]);

    const admin = await User.create({
      name: 'Platform Admin',
      email: 'admin@foodrescue.org',
      password: 'Password123!',
      role: 'admin',
      phone: '+91 80 4123 8900',
      organizationName: 'FoodRescue India HQ',
      address: 'Vidhana Soudha Road, Ambedkar Veedhi, Bengaluru, Karnataka 560001',
      location: { lat: 12.9796, lng: 77.5912 },
      isVerified: true,
    });

    const restaurant1 = await User.create({
      name: 'Chef Marco Rossi',
      email: 'restaurant@foodrescue.org',
      password: 'Password123!',
      role: 'restaurant',
      phone: '+91 98450 11223',
      organizationName: 'Green Olive Bistro',
      address: '100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038',
      location: { lat: 12.9784, lng: 77.6408 },
      isVerified: true,
    });

    const restaurant2 = await User.create({
      name: 'Elena Vance',
      email: 'bakery@foodrescue.org',
      password: 'Password123!',
      role: 'restaurant',
      phone: '+91 98450 22334',
      organizationName: 'Sunrise Artisan Bakery & Hotel',
      address: 'MG Road, Ashok Nagar, Bengaluru, Karnataka 560001',
      location: { lat: 12.9756, lng: 77.6066 },
      isVerified: true,
    });

    const ngoUser1 = await User.create({
      name: 'Sarah Jenkins',
      email: 'ngo@foodrescue.org',
      password: 'Password123!',
      role: 'ngo',
      phone: '+91 98450 33445',
      organizationName: 'Hope Community Shelter',
      address: '80 Feet Road, Koramangala 4th Block, Bengaluru, Karnataka 560034',
      location: { lat: 12.9352, lng: 77.6245 },
      isVerified: true,
    });

    const ngoUser2 = await User.create({
      name: 'David Chen',
      email: 'pendingngo@foodrescue.org',
      password: 'Password123!',
      role: 'ngo',
      phone: '+91 98450 44556',
      organizationName: 'Bengaluru Youth Kitchen',
      address: '11th Cross, Malleswaram, Bengaluru, Karnataka 560003',
      location: { lat: 13.0035, lng: 77.5704 },
      isVerified: false,
    });

    const ngoProfile1 = await NGO.create({
      user: ngoUser1._id,
      organizationName: 'Hope Community Shelter',
      registrationNumber: 'NGO-KA-2021-8842',
      organizationType: 'Shelter',
      description: 'Providing hot daily meals and safe overnight shelter for 250+ individuals in Bengaluru.',
      capacityMealsPerDay: 250,
      address: '80 Feet Road, Koramangala 4th Block, Bengaluru, Karnataka 560034',
      location: { lat: 12.9352, lng: 77.6245 },
      contactPerson: 'Sarah Jenkins',
      contactPhone: '+91 98450 33445',
      verificationStatus: 'verified',
      verifiedBy: admin._id,
      verifiedAt: new Date(),
    });

    await NGO.create({
      user: ngoUser2._id,
      organizationName: 'Bengaluru Youth Kitchen',
      registrationNumber: 'NGO-KA-2024-1190',
      organizationType: 'Community Kitchen',
      description: 'After-school nutrition program supporting underserved families across Malleswaram.',
      capacityMealsPerDay: 120,
      address: '11th Cross, Malleswaram, Bengaluru, Karnataka 560003',
      location: { lat: 13.0035, lng: 77.5704 },
      contactPerson: 'David Chen',
      contactPhone: '+91 98450 44556',
      verificationStatus: 'pending',
    });

    const volunteer1 = await User.create({
      name: 'Alex Rivera',
      email: 'volunteer@foodrescue.org',
      password: 'Password123!',
      role: 'volunteer',
      phone: '+91 98450 55667',
      address: '4th Block, Jayanagar, Bengaluru, Karnataka 560011',
      location: { lat: 12.9299, lng: 77.5838 },
      vehicleType: 'Electric Cargo Van',
      availabilityStatus: 'available',
      isVerified: true,
    });

    const now = Date.now();
    const hoursFromNow = (h) => new Date(now + h * 60 * 60 * 1000);
    const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000);

    const donation1 = await Donation.create({
      donor: restaurant1._id,
      foodName: 'Mediterranean Herb Pasta & Salad Trays',
      category: 'Cooked Meals',
      description: 'Freshly prepared vegetarian penne arrabbiata with roasted vegetables and garden salads in sealed aluminum catering trays.',
      quantity: 45,
      quantityUnit: 'servings',
      foodType: 'Veg',
      preparationTime: hoursAgo(1),
      expiryTime: hoursFromNow(5),
      pickupAddress: '100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038',
      location: { lat: 12.9784, lng: 77.6408 },
      allergens: ['Gluten'],
      allergenNotes: 'Contains wheat pasta. Prepared in a nut-free kitchen.',
      status: 'Available',
    });

    const donation2 = await Donation.create({
      donor: restaurant2._id,
      foodName: 'Artisan Sourdough Loaves & Croissants',
      category: 'Bakery & Bread',
      description: 'End-of-day assorted sourdough loaves, whole-wheat baguettes, and butter croissants baked this morning.',
      quantity: 30,
      quantityUnit: 'boxes',
      foodType: 'Veg',
      preparationTime: hoursAgo(4),
      expiryTime: hoursFromNow(14),
      pickupAddress: 'MG Road, Ashok Nagar, Bengaluru, Karnataka 560001',
      location: { lat: 12.9756, lng: 77.6066 },
      allergens: ['Gluten', 'Dairy'],
      allergenNotes: 'Contains wheat and butter.',
      status: 'Available',
    });

    const donation3 = await Donation.create({
      donor: restaurant1._id,
      foodName: 'Grilled Chicken Rice Bowls',
      category: 'Cooked Meals',
      description: 'High-protein herb grilled chicken with steamed jasmine rice and broccoli.',
      quantity: 25,
      quantityUnit: 'servings',
      foodType: 'Non-Veg',
      preparationTime: hoursAgo(2),
      expiryTime: hoursFromNow(3),
      pickupAddress: '100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038',
      location: { lat: 12.9784, lng: 77.6408 },
      allergens: ['None'],
      allergenNotes: 'Gluten-free and dairy-free.',
      status: 'Requested',
    });

    const donation4 = await Donation.create({
      donor: restaurant2._id,
      foodName: 'Organic Fresh Fruit & Juice Crates',
      category: 'Fruits & Vegetables',
      description: 'Surplus conference catering crates of apples, bananas, oranges, and cold-pressed orange juice.',
      quantity: 20,
      quantityUnit: 'kg',
      foodType: 'Vegan',
      preparationTime: hoursAgo(3),
      expiryTime: hoursFromNow(24),
      pickupAddress: 'MG Road, Ashok Nagar, Bengaluru, Karnataka 560001',
      location: { lat: 12.9756, lng: 77.6066 },
      allergens: ['None'],
      status: 'Reserved',
      assignedNgo: ngoUser1._id,
      reservedAt: hoursAgo(1),
    });

    const donation5 = await Donation.create({
      donor: restaurant1._id,
      foodName: 'Event Banquet Vegetable Biryani',
      category: 'Cooked Meals',
      description: 'Aromatic basmati rice cooked with seasonal vegetables and spices.',
      quantity: 80,
      quantityUnit: 'servings',
      foodType: 'Vegan',
      preparationTime: hoursAgo(26),
      expiryTime: hoursAgo(20),
      pickupAddress: '100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038',
      location: { lat: 12.9784, lng: 77.6408 },
      allergens: ['None'],
      status: 'Completed',
      assignedNgo: ngoUser1._id,
      assignedVolunteer: volunteer1._id,
      reservedAt: hoursAgo(25),
      completedAt: hoursAgo(22),
    });

    await Donation.create({
      donor: restaurant2._id,
      foodName: 'Morning Buffet Dairy Yogurt Cups',
      category: 'Dairy & Beverages',
      description: 'Individual sealed yogurt parfaits from hotel breakfast service.',
      quantity: 18,
      quantityUnit: 'servings',
      foodType: 'Veg',
      preparationTime: hoursAgo(10),
      expiryTime: hoursAgo(2),
      pickupAddress: 'MG Road, Ashok Nagar, Bengaluru, Karnataka 560001',
      location: { lat: 12.9756, lng: 77.6066 },
      allergens: ['Dairy'],
      status: 'Expired',
    });

    await DonationRequest.create({
      donation: donation3._id,
      ngo: ngoUser1._id,
      ngoProfile: ngoProfile1._id,
      donor: restaurant1._id,
      message: 'Our Koramangala shelter dinner service starts in 90 minutes and can distribute all 25 bowls.',
      requestedServings: 25,
      status: 'Pending',
    });

    await DonationRequest.create({
      donation: donation4._id,
      ngo: ngoUser1._id,
      ngoProfile: ngoProfile1._id,
      donor: restaurant2._id,
      message: 'Need fresh fruit crates for tomorrow morning breakfast.',
      requestedServings: 20,
      status: 'Accepted',
      respondedAt: hoursAgo(1),
    });

    const pendingDelivery = await Delivery.create({
      donation: donation4._id,
      donor: restaurant2._id,
      ngo: ngoUser1._id,
      pickupAddress: donation4.pickupAddress,
      pickupLocation: donation4.location,
      dropoffAddress: ngoProfile1.address,
      dropoffLocation: ngoProfile1.location,
      status: 'Pending Assignment',
      distanceKm: 4.9,
    });

    await Delivery.create({
      donation: donation5._id,
      donor: restaurant1._id,
      ngo: ngoUser1._id,
      volunteer: volunteer1._id,
      pickupAddress: donation5.pickupAddress,
      pickupLocation: donation5.location,
      dropoffAddress: ngoProfile1.address,
      dropoffLocation: ngoProfile1.location,
      status: 'Delivered',
      distanceKm: 5.1,
      assignedAt: hoursAgo(24),
      pickedUpAt: hoursAgo(23.5),
      inTransitAt: hoursAgo(23),
      deliveredAt: hoursAgo(22.5),
    });

    await Notification.create([
      {
        recipient: restaurant1._id,
        type: 'REQUEST_RECEIVED',
        title: 'New NGO Request Received',
        message: 'Hope Community Shelter requested "Grilled Chicken Rice Bowls".',
        relatedDonation: donation3._id,
      },
      {
        recipient: ngoUser1._id,
        type: 'NEW_DONATION',
        title: 'New Surplus Food Available',
        message: 'Green Olive Bistro (Indiranagar) listed 45 servings of Mediterranean Herb Pasta & Salad Trays.',
        relatedDonation: donation1._id,
      },
      {
        recipient: volunteer1._id,
        type: 'DELIVERY_AVAILABLE',
        title: 'New Pickup Assignment Available',
        message: 'Delivery needed for Organic Fresh Fruit & Juice Crates from MG Road, Bengaluru to Koramangala 4th Block, Bengaluru.',
        relatedDonation: donation4._id,
        relatedDelivery: pendingDelivery._id,
      },
    ]);

    await Report.create({
      reporter: ngoUser1._id,
      targetType: 'platform',
      subject: 'Packaging feedback for evening pickups',
      description: 'Sealed aluminum trays worked great during transit; recommending insulated bags for hot meals.',
      severity: 'low',
      status: 'open',
    });

    console.log('Database seeded successfully (Bengaluru, Karnataka, India)!');
    console.log('Demo Accounts (Password: Password123!):');
    console.log('  Admin:      admin@foodrescue.org');
    console.log('  Restaurant: restaurant@foodrescue.org');
    console.log('  NGO (Ver.): ngo@foodrescue.org');
    console.log('  NGO (Pend): pendingngo@foodrescue.org');
    console.log('  Volunteer:  volunteer@foodrescue.org');

    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
};

seed();
