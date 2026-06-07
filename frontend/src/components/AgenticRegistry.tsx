import React from 'react';
import { Box, Typography } from '@mui/material';
import ProductCarousel from './ProductCarousel';
import OrderTracker from './OrderTracker';
import DiscountBanner from './DiscountBanner';
import { ProductCarouselSchema, OrderTrackerSchema, DiscountBannerSchema } from '../../../shared/schemas';

// Registry maps Gemini tool names to our React components and their corresponding Zod schemas
const REGISTRY: Record<string, { component: React.FC<any>, schema: any }> = {
  ui_product_carousel: { component: ProductCarousel, schema: ProductCarouselSchema },
  ui_order_tracker: { component: OrderTracker, schema: OrderTrackerSchema },
  ui_discount_banner: { component: DiscountBanner, schema: DiscountBannerSchema },
};

export function renderAgenticComponent(toolName: string, props: any, key: string) {
  const registryEntry = REGISTRY[toolName];
  
  if (!registryEntry) {
    return (
      <Box key={key} sx={{ p: 2, bgcolor: 'error.light', color: 'error.contrastText', borderRadius: 2, my: 1 }}>
        <Typography variant="body2">
          <strong>Error:</strong> Unknown component <code>{toolName}</code> requested by AI.
        </Typography>
      </Box>
    );
  }

  const { component: Component, schema } = registryEntry;

  // Perform runtime Zod validation on the props hallucinated by the AI
  const parsed = schema.safeParse(props);

  if (!parsed.success) {
    return (
      <Box key={key} sx={{ p: 2, bgcolor: 'warning.light', color: 'warning.contrastText', borderRadius: 2, my: 1 }}>
        <Typography variant="body2" fontWeight="bold" sx={{ mb: 1 }}>
          ⚠️ AI provided invalid data for {toolName}:
        </Typography>
        <Typography variant="caption" component="pre" sx={{ whiteSpace: 'pre-wrap', m: 0 }}>
          {parsed.error.message}
        </Typography>
      </Box>
    );
  }

  // If validation passes, render the component with the safely typed and parsed data
  return <Component key={key} {...parsed.data} />;
}
