import mongoose, { Document, Schema } from 'mongoose';

export interface IStudent extends Document {
  // All data fields stored as Level2(Level1(plaintext))
  fullName: string;
  email: string;
  phoneNumber: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  courseEnrolled: string;
  password: string;
  // Hashed fields for login/search (not reversible)
  emailHash: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}

const StudentSchema = new Schema<IStudent>(
  {
    fullName: { type: String, required: true },
    email: { type: String, required: true },
    emailHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    phoneNumber: { type: String, required: true },
    dateOfBirth: { type: String, required: true },
    gender: { type: String, required: true },
    address: { type: String, required: true },
    courseEnrolled: { type: String, required: true },
    password: { type: String, required: true },
    passwordHash: { type: String, required: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        // Never expose hash fields or __v to the client
        delete ret['emailHash'];
        delete ret['passwordHash'];
        delete ret['__v'];
        return ret;
      },
    },
  }
);

export default mongoose.model<IStudent>('Student', StudentSchema);
