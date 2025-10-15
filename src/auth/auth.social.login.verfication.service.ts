import {
    BadRequestException,
    Injectable,
    NotFoundException,
    UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

@Injectable()
export class AuthSocialLoginVerificationService {
    constructor(private configService: ConfigService) {}

    async googleVerification(token: string, useAccessToken: boolean) {
        try {
            console.log('GOOGLE VERIFICATIOn ');
            const client_id =
                this.configService.get<string>('GOOGLE_CLIENT_ID');
            let payload;

            if (useAccessToken) {
                // Use the access token to get the user's profile information
                const response = await axios.get(
                    `https://www.googleapis.com/oauth2/v1/tokeninfo?access_token=${token}`,
                );
                payload = response.data;
                if (payload.audience !== client_id) {
                    throw new BadRequestException('Invalid Auth Token');
                }
            } else {
                // Default verification using id_token
                const response = await axios.get(
                    `https://oauth2.googleapis.com/tokeninfo?id_token=${token}`,
                );
                payload = response.data;
                if (payload.aud !== client_id) {
                    throw new BadRequestException('Invalid Auth Token');
                }
            }
            console.log('paylooad', payload);
            // Return the user details based on the payload
            return {
                fullName: payload.name || payload.given_name || '',
                socialId: payload.sub || payload.user_id || '',
                email: payload.email || '',
                profileImage: payload.picture || payload.profileImage || '',
            };
        } catch (error) {
            console.log(error);
            throw new BadRequestException('Invalid Google Auth Token');
        }
    }

    async facebookVerification(token_id: string) {
        try {
            const facebookAppId =
                this.configService.get<string>('FACEBOOK_APP_ID');
            const facebookAppSecret = this.configService.get<string>(
                'FACEBOOK_APP_SECRET',
            );
            const userUrl = `https://graph.facebook.com/me?access_token=${token_id}&fields=id,name,email,first_name,last_name,picture`;
            const userResponse = await axios.get(userUrl);
            const userData = userResponse.data;

            return {
                fullName: userData.name,
                socialId: userData.id,
                email: userData.email,
                profileImage: userData.picture.data.url,
            };
        } catch (error) {
            throw new BadRequestException('Invalid Fb token ');
        }
    }
}

//   async appleVerification(token_id: string) {
//     console.log('apple token id=====================>', token_id);
//     try {
//       const decoded = jwt.decode(token_id, {
//         complete: true,
//       });
//       console.log('decoded apple token=========>', decoded);
//       if (!decoded || !decoded.header || !decoded.header.kid) {
//         throw new UnauthorizedException('Invalid Apple Token');
//       }

//       const response = await axios.get(
//         'https://appleid.apple.com/auth/oauth2/v2/keys',
//       );
//       const key = response.data.keys.find(
//         (k: { kid: string }) => k.kid === decoded.header.kid,
//       );
//       if (!key) {
//         throw new NotFoundException('Apple Public Key not found');
//       }
//       const publicKey = crypto.createPublicKey({ key, format: 'jwk' });

//       // console.log(
//       //   "publicKey PEM format:\n",
//       //   publicKey.export({ format: "pem", type: "spki" })
//       // );

//       const verifiedToken = jwt.verify(token_id, publicKey, {
//         algorithms: ['RS256'],
//         audience: this.configService.get('APPLE_CLIENT_ID'),
//         issuer: 'https://appleid.apple.com',
//       });

//       const { email, sub } = verifiedToken as JwtAppleLoginTokenPayload;
//       const username = email.split('@')[0];
//       const parts = username.split(/[\._\-]/);
//       const fullName = parts
//         .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
//         .join(' ');
//       return {
//         fullName: fullName,
//         socialId: sub,
//         email: email,
//       };
//     } catch (error) {
//       console.log(error);
//       throw new BadRequestException('Invalid Apple Auth Token');
//     }
//   }

// async instagramVerification(token_id: string) {
//   try {
//     const userUrl = `https://graph.instagram.com/me?access_token=${token_id}&fields=id,username,account_type,media_count`;
//     const userResponse = await axios.get(userUrl);
//     const userData = userResponse.data;

//     return {
//       username: userData.username,
//       socialId: userData.id,
//       accountType: userData.account_type,
//       mediaCount: userData.media_count,
//     };
//   } catch (error) {
//     throw new BadRequestException('Invalid Instagram token');
//   }
// }

// async xVerification(token_id: string) {
//   try {
//     const userUrl = `https://api.twitter.com/2/me?access_token=${token_id}`;
//     const userResponse = await axios.get(userUrl, {
//       headers: { Authorization: `Bearer ${token_id}` },
//     });
//     const userData = userResponse.data;

//     return {
//       username: userData.username,
//       socialId: userData.id,
//       name: userData.name,
//       profileImage: userData.profile_image_url,
//     };
//   } catch (error) {
//     throw new BadRequestException('Invalid X (Twitter) token');
//   }
// }
