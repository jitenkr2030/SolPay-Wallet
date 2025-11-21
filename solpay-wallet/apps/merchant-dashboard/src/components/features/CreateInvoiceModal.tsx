'use client';

import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input, TextArea } from '../ui/Input';
import { Button } from '../ui/Button';
import { useCreateInvoice } from '../../hooks';
import { useModalStore } from '../../lib/store';

export const CreateInvoiceModal: React.FC = () => {
  const { createInvoiceOpen, setCreateInvoiceOpen } = useModalStore();
  const { mutate: createInvoice, isLoading } = useCreateInvoice();
  
  const [formData, setFormData] = useState({
    amount: '',
    description: '',
    expiresIn: '60',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      newErrors.amount = 'Please enter a valid amount';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    }

    if (!formData.expiresIn || parseInt(formData.expiresIn) < 5) {
      newErrors.expiresIn = 'Expiration must be at least 5 minutes';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) return;

    createInvoice(
      {
        amount: parseFloat(formData.amount),
        description: formData.description,
        expiresIn: parseInt(formData.expiresIn),
      },
      {
        onSuccess: () => {
          setFormData({ amount: '', description: '', expiresIn: '60' });
          setCreateInvoiceOpen(false);
        },
      }
    );
  };

  const handleClose = () => {
    if (!isLoading) {
      setFormData({ amount: '', description: '', expiresIn: '60' });
      setErrors({});
      setCreateInvoiceOpen(false);
    }
  };

  return (
    <Modal
      isOpen={createInvoiceOpen}
      onClose={handleClose}
      title="Create New Invoice"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Amount (SOL)"
          name="amount"
          type="number"
          step="0.0001"
          placeholder="0.00"
          value={formData.amount}
          onChange={handleChange}
          error={errors.amount}
          disabled={isLoading}
        />

        <TextArea
          label="Description"
          name="description"
          placeholder="Payment for..."
          rows={3}
          value={formData.description}
          onChange={handleChange}
          error={errors.description}
          disabled={isLoading}
        />

        <Input
          label="Expires In (minutes)"
          name="expiresIn"
          type="number"
          min="5"
          placeholder="60"
          value={formData.expiresIn}
          onChange={handleChange}
          error={errors.expiresIn}
          helperText="Invoice will expire after this duration"
          disabled={isLoading}
        />

        <div className="flex gap-3 pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={handleClose}
            disabled={isLoading}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={isLoading}
            className="flex-1"
          >
            Create Invoice
          </Button>
        </div>
      </form>
    </Modal>
  );
};
