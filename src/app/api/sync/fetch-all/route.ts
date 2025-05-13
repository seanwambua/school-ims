import { NextResponse } from 'next/server';
import clientPromise, { dbName } from '@/lib/mongodb';
import type { AllCloudData } from '@/lib/types';

async function getCollections() {
  const client = await clientPromise;
  const db = client.db(dbName);
  return {
    items: db.collection('items'),
    locations: db.collection('locations'),
    requisitions: db.collection('requisitions'),
    fulfillments: db.collection('fulfillments'),
    purchaseOrders: db.collection('purchase_orders'),
    settings: db.collection('settings'),
  };
}

export async function GET() {
  try {
    const { items, locations, requisitions, fulfillments, purchaseOrders, settings } = await getCollections();
    
    const fetchedItems = await items.find({}).toArray();
    const fetchedLocations = await locations.find({}).toArray();
    const fetchedRequisitions = await requisitions.find({}).toArray();
    const fetchedFulfillments = await fulfillments.find({}).toArray();
    const fetchedPurchaseOrders = await purchaseOrders.find({}).toArray();
    
    const mainSettingsDoc = await settings.findOne({ _id: 'main_settings' });
    const fetchedSettings = mainSettingsDoc ? {
        categories: mainSettingsDoc.categories || [],
        units: mainSettingsDoc.units || [],
        suppliers: mainSettingsDoc.suppliers || [],
        staffMembers: (mainSettingsDoc.staffMembers || []).map((s:any) => ({...s, lastUpdated: new Date(s.lastUpdated)})),
        grades: (mainSettingsDoc.grades || []).map((g:any) => ({...g, lastUpdated: new Date(g.lastUpdated)})),
        lastUpdated: mainSettingsDoc.lastUpdated ? new Date(mainSettingsDoc.lastUpdated) : new Date(0),
    } : { categories: [], units: [], suppliers: [], staffMembers:[], grades:[], lastUpdated: new Date(0) };

    const responseData: AllCloudData = {
      items: fetchedItems.map((doc: any) => ({ ...doc, id: doc._id.toString(), _id: undefined, lastUpdated: new Date(doc.lastUpdated) })),
      locations: fetchedLocations.map((doc: any) => ({ ...doc, id: doc._id.toString(), _id: undefined, lastUpdated: new Date(doc.lastUpdated) })),
      requisitions: fetchedRequisitions.map((doc: any) => ({ ...doc, id: doc._id.toString(), _id: undefined, lastUpdated: new Date(doc.lastUpdated) })),
      fulfillments: fetchedFulfillments.map((doc: any) => ({ ...doc, id: doc._id.toString(), _id: undefined, lastUpdated: new Date(doc.lastUpdated) })),
      purchaseOrders: fetchedPurchaseOrders.map((doc: any) => ({ ...doc, id: doc._id.toString(), _id: undefined, lastUpdated: new Date(doc.lastUpdated) })),
      settings: fetchedSettings,
    };
    return NextResponse.json(responseData);
  } catch (error) {
    console.error('Error fetching all cloud data API:', error);
    return NextResponse.json({ error: 'Failed to fetch data from cloud.' }, { status: 500 });
  }
}