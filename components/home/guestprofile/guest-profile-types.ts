export interface GuestDocumentItem {
    id: string;
    isPrimaryGuest: boolean;
    memberName: string;
    documentType: "aadhaar" | "passport" | "driving_license" | "voter_id" | "national_id" | "other";
    documentTypeName: string;
    documentNumber?: string;
    fileUrl: string;
    fileName: string;
    fileSize?: number;
    bookingReference?: string;
    verificationStatus: "unverified" | "pending" | "verified" | "rejected";
    createdAt?: string;
    updatedAt?: string;
}

export type GuestOccupation =
    | "student"
    | "research_scholar"
    | "intern_trainee"
    | "job_seeker"
    | "entrepreneur_founder"
    | "business_owner"
    | "executive_cxo"
    | "freelancer"
    | "consultant"
    | "digital_nomad"
    | "software_it"
    | "data_ai_scientist"
    | "engineer_core"
    | "architect_planner"
    | "corporate_employee"
    | "finance_banking"
    | "accountant_ca"
    | "legal_lawyer"
    | "hr_recruiter"
    | "sales_marketing"
    | "operations_supply_chain"
    | "doctor_surgeon"
    | "nurse_paramedic"
    | "pharmacist"
    | "psychologist_therapist"
    | "scientist_researcher"
    | "teacher_educator"
    | "professor_academic"
    | "coach_trainer"
    | "government_employee"
    | "defense_armed_forces"
    | "law_enforcement_fire"
    | "diplomat_public_policy"
    | "ngo_social_worker"
    | "artist_designer"
    | "content_creator"
    | "journalist_media"
    | "actor_musician"
    | "writer_author"
    | "photographer_filmmaker"
    | "athlete_sports"
    | "tourist_traveler"
    | "hospitality_hotel"
    | "chef_culinary"
    | "aviation_maritime"
    | "retail_ecommerce"
    | "real_estate"
    | "skilled_trade"
    | "manufacturing_factory"
    | "driver_delivery"
    | "agriculture_farmer"
    | "beauty_wellness"
    | "homemaker"
    | "retired"
    | "self_employed";

export const GUEST_OCCUPATION_OPTIONS: { value: GuestOccupation; label: string }[] = [
    // Education & Early Career
    { value: "student", label: "Student" },
    { value: "research_scholar", label: "Research Scholar / PhD" },
    { value: "intern_trainee", label: "Intern / Trainee" },
    { value: "job_seeker", label: "Job Seeker" },

    // Business, Leadership & Independent Work
    { value: "entrepreneur_founder", label: "Entrepreneur / Founder" },
    { value: "business_owner", label: "Business Owner / Trader" },
    { value: "executive_cxo", label: "Executive / C-Suite (CEO, CTO, CFO)" },
    { value: "freelancer", label: "Freelancer / Independent Contractor" },
    { value: "consultant", label: "Consultant / Advisor" },
    { value: "digital_nomad", label: "Digital Nomad / Remote Worker" },

    // Technology & Engineering
    { value: "software_it", label: "Software / IT Professional" },
    { value: "data_ai_scientist", label: "Data Scientist / AI & ML Engineer" },
    { value: "engineer_core", label: "Core Engineer (Civil, Mechanical, Electrical)" },
    { value: "architect_planner", label: "Architect / Urban Planner" },

    // Corporate, Finance & Legal
    { value: "corporate_employee", label: "Corporate / Salaried Employee" },
    { value: "finance_banking", label: "Finance / Banking / Insurance" },
    { value: "accountant_ca", label: "Accountant / Chartered Accountant (CA)" },
    { value: "legal_lawyer", label: "Lawyer / Legal Professional" },
    { value: "hr_recruiter", label: "Human Resources / Recruiter" },
    { value: "sales_marketing", label: "Sales / Marketing / PR" },
    { value: "operations_supply_chain", label: "Operations / Supply Chain / Logistics" },

    // Healthcare & Sciences
    { value: "doctor_surgeon", label: "Doctor / Surgeon" },
    { value: "nurse_paramedic", label: "Nurse / Paramedic / Allied Health" },
    { value: "pharmacist", label: "Pharmacist / Biotech Professional" },
    { value: "psychologist_therapist", label: "Psychologist / Therapist / Counselor" },
    { value: "scientist_researcher", label: "Scientist / Lab Researcher" },

    // Education & Training
    { value: "teacher_educator", label: "School Teacher / Educator" },
    { value: "professor_academic", label: "Professor / Lecturer / Academic" },
    { value: "coach_trainer", label: "Corporate Trainer / Coach / Mentor" },

    // Government, Defense & Non-Profit
    { value: "government_employee", label: "Government / Civil Servant" },
    { value: "defense_armed_forces", label: "Defense / Armed Forces" },
    { value: "law_enforcement_fire", label: "Police / Law Enforcement / Fire Services" },
    { value: "diplomat_public_policy", label: "Diplomat / Public Policy" },
    { value: "ngo_social_worker", label: "NGO / Social Worker" },

    // Media, Arts & Sports
    { value: "artist_designer", label: "Artist / Graphic & UI/UX Designer" },
    { value: "content_creator", label: "Content Creator / Influencer / YouTuber" },
    { value: "journalist_media", label: "Journalist / Media & Broadcasting" },
    { value: "actor_musician", label: "Actor / Musician / Performing Artist" },
    { value: "writer_author", label: "Writer / Author / Editor" },
    { value: "photographer_filmmaker", label: "Photographer / Filmmaker" },
    { value: "athlete_sports", label: "Athlete / Sports Professional" },

    // Hospitality, Travel & Retail
    { value: "tourist_traveler", label: "Tourist / Traveler" },
    { value: "hospitality_hotel", label: "Hospitality / Hotel & Tourism" },
    { value: "chef_culinary", label: "Chef / Culinary Professional" },
    { value: "aviation_maritime", label: "Aviation / Pilot / Maritime" },
    { value: "retail_ecommerce", label: "Retail / Store Manager / E-Commerce" },
    { value: "real_estate", label: "Real Estate Agent / Broker" },

    // Trades, Agriculture & Services
    { value: "skilled_trade", label: "Skilled Trade (Electrician, Plumber, Mechanic)" },
    { value: "manufacturing_factory", label: "Manufacturing / Industrial Worker" },
    { value: "driver_delivery", label: "Driver / Fleet / Delivery Partner" },
    { value: "agriculture_farmer", label: "Agriculture / Farmer / Agribusiness" },
    { value: "beauty_wellness", label: "Beauty / Fitness / Wellness Professional" },

    // Non-Employed / Personal Status
    { value: "homemaker", label: "Homemaker" },
    { value: "retired", label: "Retired" },
    { value: "self_employed", label: "Self-Employed" },
];

export function getGuestOccupationLabel(occupation?: GuestOccupation): string | null {
    if (!occupation) return null;
    return GUEST_OCCUPATION_OPTIONS.find((opt) => opt.value === occupation)?.label ?? occupation.replace(/_/g, " ");
}

export interface GuestProfile {
    id?: string | number;
    fullName: string;
    email: string;
    phone: string;
    avatarUrl?: string;
    dateOfBirth?: string;
    gender?: "male" | "female" | "other" | "prefer_not_to_say";
    occupation?: GuestOccupation;
    bio?: string;
    city?: string;
    state?: string;
    country?: string;
    postalCode?: string;
    emergencyContactName?: string;
    emergencyContactPhone?: string;
    emergencyContactRelation?: string;
    maxDocumentUploads?: number;
    idType?: "aadhaar" | "passport" | "driving_license" | "voter_id" | "national_id" | "other";
    aadhaarNumber?: string;
    aadhaarFileUrl?: string;
    aadhaarFileName?: string;
    idVerificationStatus?: "unverified" | "pending" | "verified" | "rejected";
    shareIdWithHost?: boolean;
    isEmailVerified?: boolean;
    isPhoneVerified?: boolean;
    verifiedAt?: string;
    rejectionReason?: string;
    documents?: GuestDocumentItem[];
    stats?: {
        totalTrips: number;
        completedStays: number;
        reviewsCount: number;
        memberSince: string;
    };
}

export interface GuestTripSummary {
    id: string;
    bookingRef: string;
    propertyName: string;
    propertyType: "hostel" | "hotel" | "vacation_rental";
    propertyId?: string | number;
    propertySlug?: string;
    roomTitle?: string;
    location?: string;
    checkIn: string;
    checkOut: string;
    status: "upcoming" | "active" | "confirmed" | "pending" | "completed" | "cancelled";
    totalAmount: number;
    paymentStatus?: string;
    thumbnailUrl?: string;
    hasReviewed?: boolean;
    reviewRating?: number | null;
    reviewComment?: string | null;
}
