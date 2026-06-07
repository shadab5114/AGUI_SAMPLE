import { Box, Card, CardContent, CardMedia, Typography, Rating, Button, IconButton } from '@mui/material';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';
import { useRef } from 'react';

export interface ProductCarouselProps {
  products: {
    id: string;
    name: string;
    price: number;
    imageUrl: string;
    rating: number;
  }[];
}

export default function ProductCarousel({ products }: ProductCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const { scrollLeft, clientWidth } = scrollRef.current;
      const scrollTo = direction === 'left' ? scrollLeft - clientWidth + 100 : scrollLeft + clientWidth - 100;
      scrollRef.current.scrollTo({ left: scrollTo, behavior: 'smooth' });
    }
  };

  return (
    <Box sx={{ position: 'relative', my: 2, width: '100%', maxWidth: '600px' }}>
      <Box 
        ref={scrollRef}
        sx={{ 
          display: 'flex', 
          overflowX: 'auto', 
          gap: 2, 
          pb: 2,
          scrollSnapType: 'x mandatory',
          scrollbarWidth: 'none',
          '&::-webkit-scrollbar': { display: 'none' }
        }}
      >
        {products.map((product) => (
          <Card 
            key={product.id} 
            sx={{ 
              minWidth: 220, 
              maxWidth: 220, 
              flexShrink: 0, 
              scrollSnapAlign: 'start',
              borderRadius: 3,
              boxShadow: '0 8px 24px rgba(0,0,0,0.12)'
            }}
          >
            <CardMedia
              component="img"
              height="140"
              image={product.imageUrl || 'https://via.placeholder.com/220x140?text=No+Image'}
              alt={product.name}
            />
            <CardContent>
              <Typography variant="h6" component="div" sx={{ fontSize: '1rem', fontWeight: 'bold', mb: 0.5 }} noWrap>
                {product.name}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                ${product.price.toFixed(2)}
              </Typography>
              <Rating value={product.rating} readOnly size="small" precision={0.5} sx={{ mb: 2 }} />
              <Button variant="contained" color="primary" fullWidth sx={{ borderRadius: 2 }}>
                Add to Cart
              </Button>
            </CardContent>
          </Card>
        ))}
      </Box>
      
      {/* Scroll controls */}
      <IconButton 
        onClick={() => scroll('left')}
        sx={{ 
          position: 'absolute', 
          left: -16, 
          top: '40%', 
          bgcolor: 'background.paper',
          boxShadow: 2,
          '&:hover': { bgcolor: 'background.default' }
        }}
        size="small"
      >
        <ArrowBackIosNewIcon fontSize="small" />
      </IconButton>
      <IconButton 
        onClick={() => scroll('right')}
        sx={{ 
          position: 'absolute', 
          right: -16, 
          top: '40%', 
          bgcolor: 'background.paper',
          boxShadow: 2,
          '&:hover': { bgcolor: 'background.default' }
        }}
        size="small"
      >
        <ArrowForwardIosIcon fontSize="small" />
      </IconButton>
    </Box>
  );
}
