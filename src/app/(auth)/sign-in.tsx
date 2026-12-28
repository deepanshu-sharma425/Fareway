import { AuthScreen } from '@/components/AuthScreen';
import { aboutFareway } from '@/lib/metadata';

export const generateMetadata = () => aboutFareway;

export default function SignIn() {
  return <AuthScreen mode="sign-in" />;
}
