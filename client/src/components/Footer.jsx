import { Link } from 'react-router-dom';
import { Leaf, Mail, MapPin, Phone } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#16A34A] text-white">
                <Leaf className="h-5 w-5" />
              </div>
              <span className="text-xl font-extrabold text-[#14532D]">FoodRescue</span>
            </div>
            <p className="mt-3 max-w-md text-sm text-slate-600 leading-relaxed">
              Smart Food Surplus & NGO Matching Platform connecting restaurants, hotels, verified shelters, and
              volunteers to ensure fresh surplus food reaches people in need before it goes to waste.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-[#1E293B]">Platform</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/explore" className="hover:text-[#16A34A]">
                  Explore Donations
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-[#16A34A]">
                  Join as Restaurant
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-[#16A34A]">
                  Register an NGO
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-[#16A34A]">
                  Become a Volunteer
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-[#1E293B]">Contact</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#16A34A]" />
                support@foodrescue.org
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-[#16A34A]" />
                +91 80 4123 8900
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#16A34A]" />
                Bengaluru, Karnataka, India
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-100 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} FoodRescue Platform. Built with the MERN Stack.</p>
          <p>Zero Waste · Verified NGOs · Real-Time Logistics</p>
        </div>
      </div>
    </footer>
  );
}
