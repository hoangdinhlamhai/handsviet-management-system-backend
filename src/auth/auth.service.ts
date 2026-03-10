import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly jwtService: JwtService,
    ) { }

    // ===== User Queries (migrated from UsersService) =====

    async findByEmail(email: string) {
        return this.prisma.users.findFirst({ where: { email } });
    }

    async findById(id: string) {
        return this.prisma.users.findUnique({ where: { id } });
    }

    // ===== Auth Logic =====

    async validateUser(email: string, password: string) {
        const user = await this.findByEmail(email);
        if (!user || !user.password) {
            throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
        }

        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { password: _, ...result } = user;
        return result;
    }

    async register(dto: RegisterDto) {
        // Check email đã tồn tại chưa
        const existingUser = await this.findByEmail(dto.email);
        if (existingUser) {
            throw new ConflictException('Email đã được sử dụng');
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(dto.password, 10);

        // Tạo user mới
        const user = await this.prisma.users.create({
            data: {
                name: dto.name,
                email: dto.email,
                password: hashedPassword,
                phone: dto.phone,
                provider: 'credentials',
            },
        });

        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { password: _, ...result } = user;
        return result;
    }

    async login(user: any) {
        const payload = { sub: user.id, email: user.email, role: user.role };
        return {
            user,
            access_token: this.jwtService.sign(payload),
        };
    }
}
