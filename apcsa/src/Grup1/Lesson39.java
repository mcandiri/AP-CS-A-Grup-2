package Grup1;

import java.util.ArrayList;

public class Lesson39 {

	public static String set(String[] arr, int index, String item) {
		String value = arr[index];
		arr[index] = item;
		return value ;
	}
	
	public static void main(String[] args) {
		
		// ARRAYLIST 
		
		ArrayList<String> cities = new ArrayList<String>() ;  
		String[] words = new String[5]; // null , null, null, null, null 
		words[1] = "A" ;		// A , null, null, null, null 
				
		
		System.out.println(cities);
		
		// add(item)  // --end of the list--
		
		cities.add("Istanbul");
		System.out.println(cities);
		cities.add("Ankara");
		System.out.println(cities);
		cities.add("Izmir");
		System.out.println(cities);

		// add(index, item)  // insert
		cities.add(1, "Adana");
		System.out.println(cities);

		cities.add(0, "Samsun");
		System.out.println(cities);

		cities.add(3,"Konya");
		System.out.println(cities);
		// [Samsun, Istanbul, Adana, Konya, Ankara, Izmir]
		//    0		  1			2		3		4		5
		// IndexOutOfBoundsException     add(index,item)   index < 0 , index > length 
		//								 get(index)        index < 0 , index >= length 
		// 								 set(index,item)   index < 0 , index >= length 
		// 								 remove(index)   index < 0 , index >= length 

	//	cities.add(7,"Bursa");
		System.out.println(cities);
		
		System.out.println(cities.size());
		
		
		System.out.println(words[2]);
		System.out.println(cities.get(5));
		
		for(int i=0 ; i < cities.size() ; i++) {
			System.out.println(cities.get(i));
		}
		for(int i=0 ; i < words.length ; i++) {
			System.out.println(words[i]);
		}
		
		
		words[2] = "X" ;
		
		cities.set(2, "Trabzon");
		System.out.println(cities);
		
	//	String old = cities.get(3); // old = konya
		String old = cities.set(3, "Gaziantep");
		
		System.out.println(cities);
		System.out.println(old);

		// remove(index)
		String removal =	cities.remove(3);
		System.out.println(cities);
		System.out.println(removal);
		removal = cities.remove(0);
		System.out.println(removal);

		System.out.println(cities);
		cities.remove(3);
		System.out.println(cities);

		
		
	}

}
