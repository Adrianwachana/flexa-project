import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ShoppingCart, Package, Award } from "lucide-react";

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  condition: string;
  size: string;
  image_url: string;
  stock: number;
}

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (id) {
      fetchProduct();
    }
  }, [id]);

  const fetchProduct = async () => {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      console.error("Error fetching product:", error);
      toast({
        title: "Error loading product",
        variant: "destructive",
      });
      return;
    }

    setProduct(data);
    setLoading(false);
  };

  const addToCart = async () => {
    if (!session) {
      toast({
        title: "Please login to add items to cart",
      });
      navigate("/auth");
      return;
    }

    if (!product) return;

    const { error } = await supabase.from("cart_items").insert({
      user_id: session.user.id,
      product_id: product.id,
      quantity: 1,
    });

    if (error) {
      console.error("Error adding to cart:", error);
      toast({
        title: "Error adding to cart",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Added to cart successfully!",
    });
  };

  if (loading) {
    return (
      <div className="container mx-auto px-6 py-8">
        <div className="text-center">Loading...</div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container mx-auto px-6 py-8">
        <div className="text-center">Product not found</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-6 py-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full rounded-lg"
          />
        </div>

        <div>
          <h1 className="text-4xl font-bold mb-4">{product.name}</h1>
          <div className="text-3xl font-bold text-primary mb-6">
            ${product.price.toFixed(2)}
          </div>

          <div className="space-y-4 mb-6">
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <Package className="text-primary" />
                <div>
                  <div className="font-semibold">Category</div>
                  <div className="text-muted-foreground">{product.category}</div>
                </div>
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center gap-3">
                <Award className="text-primary" />
                <div>
                  <div className="font-semibold">Condition</div>
                  <div className="text-muted-foreground">{product.condition}</div>
                </div>
              </div>
            </Card>

            <Card className="p-4">
              <div className="font-semibold mb-1">Size</div>
              <div className="text-muted-foreground">{product.size}</div>
            </Card>

            <Card className="p-4">
              <div className="font-semibold mb-1">Stock</div>
              <div className="text-muted-foreground">
                {product.stock > 0 ? `${product.stock} available` : "Out of stock"}
              </div>
            </Card>
          </div>

          <p className="text-muted-foreground mb-6">{product.description}</p>

          <Button
            size="lg"
            className="w-full"
            onClick={addToCart}
            disabled={product.stock === 0}
          >
            <ShoppingCart className="mr-2" />
            {product.stock > 0 ? "Add to Cart" : "Out of Stock"}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
