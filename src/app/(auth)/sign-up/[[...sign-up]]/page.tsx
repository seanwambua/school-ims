
export default function Page() {
  return (
    <div className="flex justify-center items-center min-h-screen">
       <div className="p-8 border rounded-lg shadow-lg bg-card text-card-foreground">
        <h1 className="text-2xl font-semibold mb-4 text-center">Sign Up</h1>
        <p className="text-muted-foreground text-center">User registration is currently disabled.</p>
         <p className="text-center mt-4">
            <a href="/" className="text-primary hover:underline">Go to Dashboard</a>
        </p>
      </div>
    </div>
  );
}
