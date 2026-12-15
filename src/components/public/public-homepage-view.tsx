"use client";

import * as React from "react";
import { AmenitiesSection } from "@/components/public/amenities-section";
import { BenefitsSection } from "@/components/public/benefits-section";
import { FeaturedProperties } from "@/components/public/featured-properties";
import { HeroSection } from "@/components/public/hero-section";
import { HowItWorks } from "@/components/public/how-it-works";
import { PropertySearch } from "@/components/public/property-search";
import { PublicCTA } from "@/components/public/public-cta";
import { publicContentService } from "@/mock/services/public-content.service";
import { publicPropertyService } from "@/mock/services/public-property.service";
import type {
  PublicAmenityDto,
  PublicFeaturedPropertyDto,
  PublicHomepageContentDto,
  PublicSearchFilterOptionsDto,
} from "@/types/entities";

export interface PublicHomepageViewProps {
  initialContent: PublicHomepageContentDto;
  initialFeaturedProperties: PublicFeaturedPropertyDto[];
  initialFilterOptions: PublicSearchFilterOptionsDto;
  initialAmenities: PublicAmenityDto[];
}

export function PublicHomepageView({
  initialContent,
  initialFeaturedProperties,
  initialFilterOptions,
  initialAmenities,
}: PublicHomepageViewProps) {
  const [homepageContent, setHomepageContent] =
    React.useState<PublicHomepageContentDto>(initialContent);
  const [featuredProperties, setFeaturedProperties] = React.useState<
    PublicFeaturedPropertyDto[]
  >(initialFeaturedProperties);
  const [filterOptions, setFilterOptions] =
    React.useState<PublicSearchFilterOptionsDto>(initialFilterOptions);
  const [amenities, setAmenities] =
    React.useState<PublicAmenityDto[]>(initialAmenities);

  React.useEffect(() => {
    let active = true;

    async function syncPublishedHomepage() {
      const [contentRes, filterRes, featuredRes, amenitiesRes] = await Promise.all([
        publicContentService.getHomepageContent(),
        publicPropertyService.getSearchFilterOptions(),
        publicPropertyService.listFeaturedProperties(),
        publicContentService.listPublicAmenities(),
      ]);

      if (!active) return;

      if (contentRes.success) {
        setHomepageContent(contentRes.data);
        if (contentRes.data.seo?.metaTitle) {
          document.title = contentRes.data.seo.metaTitle;
        }
      }
      if (filterRes.success) {
        setFilterOptions(filterRes.data);
      }
      if (featuredRes.success) {
        setFeaturedProperties(featuredRes.data);
      }
      if (amenitiesRes.success) {
        setAmenities(amenitiesRes.data);
      }
    }

    void syncPublishedHomepage();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-12 sm:space-y-16">
      <HeroSection content={homepageContent.hero} />

      <PropertySearch options={filterOptions} />

      <FeaturedProperties
        properties={featuredProperties}
        amenities={amenities}
      />

      <BenefitsSection content={homepageContent.benefits} />

      <AmenitiesSection amenities={amenities} />

      <HowItWorks content={homepageContent.howItWorks} />

      <PublicCTA content={homepageContent.cta} />
    </div>
  );
}
