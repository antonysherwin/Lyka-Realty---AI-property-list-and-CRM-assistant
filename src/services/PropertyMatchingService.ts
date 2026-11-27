import {
  PropertyRecord,
  ProjectRecord,
  PackageRecord,
  CustomerMatchCriteria,
  PropertyRecommendationResult,
  MatchScoreBreakdown,
} from '../types/property';

export const PropertyMatchingService = {
  /**
   * Matches candidate properties against customer criteria using strict mandatory constraints,
   * 100-point transparent scoring, and grounded fact-based explanations.
   */
  matchProperties(
    properties: PropertyRecord[],
    criteria: CustomerMatchCriteria,
    projects: ProjectRecord[] = [],
    packages: PackageRecord[] = []
  ): PropertyRecommendationResult[] {
    const projectMap = new Map<string, ProjectRecord>();
    projects.forEach((p) => projectMap.set(p.project_id, p));

    const packageMap = new Map<string, PackageRecord>();
    packages.forEach((pkg) => packageMap.set(pkg.package_id, pkg));

    const results: PropertyRecommendationResult[] = [];

    for (const property of properties) {
      // 1. Mandatory Exclusions
      if (property.availability_status !== 'available') {
        continue;
      }

      // 2. Budget Mandatory Constraint:
      // If a maximum budget is specified and NOT marked flexible, exclude properties above it.
      if (criteria.budget_max && !criteria.budget_flexible) {
        if (property.price > criteria.budget_max) {
          continue;
        }
      }

      // If minimum budget specified and property is drastically below (e.g. < 50% for luxury searches)
      if (criteria.budget_min && !criteria.budget_flexible) {
        // Allow sensible exploration, but for luxury searches with high min budget, filter out tiny budget units
        if (criteria.budget_min >= 5000000 && property.price < criteria.budget_min * 0.7) {
          continue;
        }
      }

      // 3. Location Constraint:
      // If customer specifically listed locations and not exploring all
      if (criteria.locations && criteria.locations.length > 0) {
        const matchesLocation = criteria.locations.some((loc) => {
          const lLower = loc.toLowerCase().trim();
          const commLower = property.community.toLowerCase();
          const cityLower = property.city.toLowerCase();
          const addrLower = property.address.toLowerCase();

          return (
            commLower.includes(lLower) ||
            cityLower.includes(lLower) ||
            addrLower.includes(lLower) ||
            (lLower === 'dubai marina' && commLower.includes('marina')) ||
            (lLower === 'jvc' && commLower.includes('jumeirah village circle')) ||
            (lLower === 'downtown' && commLower.includes('downtown')) ||
            (lLower === 'palm' && commLower.includes('palm jumeirah')) ||
            (lLower === 'creek' && commLower.includes('creek'))
          );
        });

        // If specific location required and not matched, exclude
        if (!matchesLocation) {
          continue;
        }
      }

      // 4. Property Type Constraint (if specified)
      if (criteria.property_types && criteria.property_types.length > 0) {
        if (!criteria.property_types.includes(property.property_type)) {
          // If customer explicitly wants 'villa' or 'townhouse', do not recommend an apartment
          if (
            criteria.property_types.includes('villa') ||
            criteria.property_types.includes('townhouse') ||
            criteria.property_types.includes('studio')
          ) {
            continue;
          }
        }
      }

      // 5. Bedroom Constraint (if specified)
      if (criteria.bedrooms && criteria.bedrooms.length > 0) {
        if (!criteria.bedrooms.includes(property.bedrooms)) {
          // If customer specifically requested 2 bedrooms, exclude studios and 4-bedrooms
          continue;
        }
      }

      // 6. Transparent Scoring (Total 100 points)
      const project = projectMap.get(property.project_id);
      const pkg = property.package_id ? packageMap.get(property.package_id) : undefined;
      const scoreBreakdown = this.calculateMatchScore(property, criteria, project, pkg);

      results.push({
        property,
        project,
        package: pkg,
        scoreBreakdown,
        rank: 1, // will be sorted and ranked below
      });
    }

    // Sort by totalScore descending
    results.sort((a, b) => b.scoreBreakdown.totalScore - a.scoreBreakdown.totalScore);

    // Assign final ranks
    results.forEach((res, index) => {
      res.rank = index + 1;
    });

    return results;
  },

  /**
   * Calculates transparent score out of 100 points based on the specified model:
   * - Budget fit: 30 points
   * - Location fit: 25 points
   * - Property type & bedroom fit: 20 points
   * - Completion & handover fit: 10 points
   * - Amenities & lifestyle fit: 10 points
   * - Payment plan fit: 5 points
   */
  calculateMatchScore(
    property: PropertyRecord,
    criteria: CustomerMatchCriteria,
    project?: ProjectRecord,
    pkg?: PackageRecord
  ): MatchScoreBreakdown {
    const matchingReasons: string[] = [];
    const unmetRequirements: string[] = [];

    // --- 1. Budget Fit (Max 30) ---
    let budgetFit = 30;
    if (criteria.budget_max) {
      if (property.price <= criteria.budget_max) {
        const diffRatio = (criteria.budget_max - property.price) / criteria.budget_max;
        if (diffRatio <= 0.2) {
          // Sweet spot right near budget ceiling
          budgetFit = 30;
          matchingReasons.push(
            `Price of AED ${property.price.toLocaleString()} fits comfortably within your target ceiling of AED ${criteria.budget_max.toLocaleString()}.`
          );
        } else if (diffRatio <= 0.4) {
          budgetFit = 28;
          matchingReasons.push(
            `Excellent value: At AED ${property.price.toLocaleString()}, this is ${(diffRatio * 100).toFixed(0)}% below your max budget.`
          );
        } else {
          budgetFit = 25;
          matchingReasons.push(`Substantially below budget: AED ${property.price.toLocaleString()}.`);
        }
      } else if (criteria.budget_flexible) {
        const overBudget = property.price - criteria.budget_max;
        const overRatio = overBudget / criteria.budget_max;
        if (overRatio <= 0.1) {
          budgetFit = 18;
          unmetRequirements.push(
            `Slightly exceeds target budget by ${(overRatio * 100).toFixed(0)}% (AED ${property.price.toLocaleString()}), shown due to flexible preference.`
          );
        } else {
          budgetFit = 10;
          unmetRequirements.push(`Over budget by AED ${overBudget.toLocaleString()}.`);
        }
      } else {
        budgetFit = 0;
      }
    } else {
      // Exploratory budget
      budgetFit = 26;
      matchingReasons.push(`Priced at verified rate of AED ${property.price.toLocaleString()}.`);
    }

    // --- 2. Location Fit (Max 25) ---
    let locationFit = 25;
    if (criteria.locations && criteria.locations.length > 0) {
      const isExactLocation = criteria.locations.some((l) =>
        property.community.toLowerCase().includes(l.toLowerCase())
      );
      if (isExactLocation) {
        locationFit = 25;
        matchingReasons.push(`Prime location in ${property.community}, exactly matching your preference.`);
      } else {
        locationFit = 16;
        matchingReasons.push(`Located in ${property.community}, highly accessible to central Dubai.`);
      }
    } else {
      // General search
      locationFit = 22;
      matchingReasons.push(`Established master community: ${property.community}.`);
    }

    // --- 3. Property Type & Bedrooms Fit (Max 20) ---
    let typeFit = 20;
    if (criteria.bedrooms !== undefined && criteria.bedrooms.length > 0) {
      if (criteria.bedrooms.includes(property.bedrooms)) {
        typeFit += 0;
        const bedLabel = property.bedrooms === 0 ? 'Studio' : `${property.bedrooms}-Bedroom`;
        matchingReasons.push(`${bedLabel} layout matches your exact space requirements.`);
      } else {
        typeFit -= 8;
        unmetRequirements.push(`Features ${property.bedrooms} bedrooms rather than desired count.`);
      }
    }
    if (criteria.property_types && criteria.property_types.length > 0) {
      if (criteria.property_types.includes(property.property_type)) {
        matchingReasons.push(`${property.property_type.toUpperCase()} layout satisfies your property type requirement.`);
      } else {
        typeFit -= 6;
      }
    }
    typeFit = Math.max(0, Math.min(20, typeFit));

    // --- 4. Completion & Handover Fit (Max 10) ---
    let completionFit = 10;
    if (criteria.completion_status) {
      if (property.completion_status === criteria.completion_status) {
        completionFit = 10;
        matchingReasons.push(
          property.completion_status === 'ready'
            ? 'Ready to move immediately with verified title deed transfer.'
            : `Off-plan handover scheduled for ${property.handover_date || 'Q4 2026'}.`
        );
      } else {
        completionFit = 5;
        unmetRequirements.push(
          `Status is ${property.completion_status} (${property.handover_date || 'Ready'}), whereas ${criteria.completion_status} was preferred.`
        );
      }
    } else {
      completionFit = 10;
      matchingReasons.push(`Handover status: ${property.handover_date || property.completion_status}.`);
    }

    // --- 5. Amenities & Lifestyle Fit (Max 10) ---
    let amenitiesFit = 8;
    if (criteria.must_have_amenities && criteria.must_have_amenities.length > 0) {
      const allAmenities = [...property.amenities, ...(project?.amenities || [])].map((a) =>
        a.toLowerCase()
      );
      let matchedCount = 0;
      criteria.must_have_amenities.forEach((req) => {
        if (allAmenities.some((a) => a.includes(req.toLowerCase()))) {
          matchedCount++;
        } else {
          unmetRequirements.push(`Missing requested amenity: ${req}`);
        }
      });
      const ratio = matchedCount / criteria.must_have_amenities.length;
      amenitiesFit = Math.round(ratio * 10);
      if (matchedCount > 0) {
        matchingReasons.push(`Includes ${matchedCount} of your desired amenities.`);
      }
    } else {
      amenitiesFit = 9;
      if (property.balcony) matchingReasons.push('Includes private balcony.');
      if (property.view) matchingReasons.push(`Features panoramic ${property.view}.`);
    }
    amenitiesFit = Math.max(0, Math.min(10, amenitiesFit));

    // --- 6. Payment Plan Fit (Max 5) ---
    let paymentFit = 5;
    if (pkg && pkg.payment_plan) {
      paymentFit = 5;
      matchingReasons.push(`Verified payment terms: ${pkg.payment_plan}.`);
    } else if (property.payment_plan_id) {
      paymentFit = 4;
    } else {
      paymentFit = 3;
    }

    const totalScore = Math.min(
      100,
      budgetFit + locationFit + typeFit + completionFit + amenitiesFit + paymentFit
    );

    return {
      totalScore,
      budgetFit,
      locationFit,
      propertyTypeAndBedsFit: typeFit,
      completionAndHandoverFit: completionFit,
      amenitiesFit,
      paymentPlanFit: paymentFit,
      isMandatoryMatch: true,
      matchingReasons,
      unmetRequirements,
    };
  },

  /**
   * Generates a grounded, factual text summary explaining the matches using verified facts only.
   * Supports both English and Tamil languages.
   */
  generateRecommendationSummary(
    matches: PropertyRecommendationResult[],
    criteria: CustomerMatchCriteria,
    language: 'en' | 'ta' = 'en'
  ): string {
    if (language === 'ta') {
      if (matches.length === 0) {
        const locationText = criteria.locations?.join(', ') || 'நீங்கள் குறிப்பிட்ட பகுதி';
        return `தற்போது ${locationText}ல் சரிபார்க்கப்பட்ட வீடுகள் இல்லை. பிற பகுதிகளை பார்க்கலாமா?`;
      }

      const top = matches[0];
      const property = top.property;
      const bedText = property.bedrooms === 0 ? 'ஸ்டுடியோ' : `${property.bedrooms} BHK`;

      return `உங்கள் தேவைக்கேற்ப ${matches.length} வீடுகள் கிடைத்துள்ளன. சிறந்த தேர்வு: ${property.community}ல் ${bedText}, விலை AED ${property.price.toLocaleString()}.`;
    }

    if (matches.length === 0) {
      const locationText = criteria.locations?.join(', ') || 'your specified location';
      return `We do not have an exact active match in ${locationText} right now. Would you like to explore nearby communities?`;
    }

    const top = matches[0];
    const property = top.property;
    const bedText = property.bedrooms === 0 ? 'studio' : `${property.bedrooms}-bedroom`;

    return `Found ${matches.length} verified ${matches.length === 1 ? 'option' : 'options'}. Top match is a ${bedText} in ${property.community} priced at AED ${property.price.toLocaleString()} (${top.scoreBreakdown.totalScore}% match).`;
  },
};
